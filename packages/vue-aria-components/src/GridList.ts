/*
 * Port of `GridList` from `packages/react-aria-components/src/GridList.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 *
 * Intentional omissions for this slice: SelectionIndicator / SharedElement,
 * DnD, Autocomplete / filtered list state, RouterProvider / full Link,
 * dom.div / render customization, data-rac.
 */

import {
  Fragment,
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  isRef,
  isVNode,
  onMounted,
  onUnmounted,
  onUpdated,
  provide,
  ref,
  toValue,
  cloneVNode,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue'
import {mergeProps, toHeroDataAttrs} from 'vue-aria'
import {useGridList} from 'vue-aria/useGridList'
import {useListState} from 'vue-stately/useListState'
import type {CollectionNode, Key} from 'vue-stately/useListState'
import type {Selection} from 'vue-stately/useMultipleSelectionState'
import {Collection as CollectionComponent} from './Collection'
import {ListStateContextKey} from './context'
import {GridListContextKey, GridListHeaderContextKey} from './gridListContext'
import {GridListItem} from './GridListItem'
import {GridListSection, GridListHeader} from './GridListSection'
import {GridListLoadMoreItem} from './GridListLoadMoreItem'
import {
  assignRef,
  assignRefIfCurrent,
  bindDom,
  domFrom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  pick,
  readAriaProp,
  readContextRef,
  readSlotContext,
} from './toolbarDom'

export interface GridListRenderProps {
  isEmpty: boolean
  isFocused: boolean
  isFocusVisible: boolean
  isDropTarget?: boolean
  layout: 'stack' | 'grid'
  orientation: 'vertical' | 'horizontal'
  state: any
}

export interface GridListProps {
  selectionMode?: 'none' | 'single' | 'multiple'
  selectionBehavior?: 'toggle' | 'replace'
  selectedKeys?: Selection
  defaultSelectedKeys?: Selection | Iterable<Key>
  disabledKeys?: Iterable<Key>
  disabledBehavior?: 'all' | 'selection'
  disallowEmptySelection?: boolean
  orientation?: 'vertical' | 'horizontal'
  layout?: 'stack' | 'grid'
  autoFocus?: boolean | 'first' | 'last'
  shouldFocusWrap?: boolean
  shouldSelectOnPressUp?: boolean
  escapeKeyBehavior?: 'clearSelection' | 'none'
  disallowTypeAhead?: boolean
  keyboardNavigationBehavior?: 'arrow' | 'tab'
  linkBehavior?: 'action' | 'selection' | 'override'
  items?: any[]
  id?: string
  slot?: string | null
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  renderEmptyState?: (props: GridListRenderProps) => any
  onAction?: (key: Key) => void
  className?: string | ((values: GridListRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: GridListRenderProps & {defaultStyle: Record<string, any>}) => any)
  UNSTABLE_focusOnEntry?: 'first' | 'last'
}

function genKey(prefix = 'item', ...segments: Array<string | number>): Key {
  const suffix = segments.join('-')
  return suffix ? `$$va-${prefix}-${suffix}` : `$$va-${prefix}`
}

function flatten(v: VNodeChild): VNode[] {
  if (v == null || typeof v === 'boolean') return []
  if (Array.isArray(v)) return v.flatMap(flatten)
  if (isVNode(v)) {
    if (v.type === Fragment) return flatten(v.children as any)
    return [v]
  }
  return []
}

function getTextContent(vnodes: VNode[] | undefined): string {
  if (!vnodes) return ''
  let out = ''
  for (const n of vnodes) {
    if (n == null) continue
    if (typeof n.children === 'string') out += n.children
    else if (Array.isArray(n.children)) out += getTextContent(n.children as any)
  }
  return out.trim()
}

function getComponentName(v: VNode): string | null {
  const t: any = v.type
  if (!t) return null
  if (typeof t === 'string') return null
  return t.name || t.__name || null
}

interface CollectionWalkResult {
  nodes: CollectionNode<any>[]
  rendered: VNode[]
  map: Map<Key, VNode>
}

function resolveVNodesFromSlot(vnode: VNode): VNode[] {
  const children = vnode.children
  if (typeof children === 'object' && children && !Array.isArray(children) && 'default' in (children as any)) {
    const fn = (children as any).default
    if (typeof fn !== 'function') return []
    try {
      return flatten(fn({} as any) ?? [])
    } catch {
      return []
    }
  }
  if (Array.isArray(children)) return flatten(children)
  return []
}

function injectGeneratedChildIds(vnodes: VNode[], path: Array<Key | number>): VNode[] {
  const injected: VNode[] = []
  let childIndex = 0
  for (const vnode of vnodes) {
    const name = getComponentName(vnode)
    const props: any = vnode.props || {}
    if (name === 'GridListItem') {
      const key = (props.id ?? null) as Key | null
      const resolvedKey = key ?? genKey('item', ...path, childIndex)
      childIndex += 1
      injected.push(key ? vnode : cloneVNode(vnode, {id: resolvedKey}))
    } else if (name === 'GridListSection') {
      const key = (props.id ?? null) as Key | null
      const sectionKey = key ?? genKey('section', ...path, childIndex)
      childIndex += 1
      const nestedVnode = cloneVNode(vnode, {id: sectionKey})
      const nestedChildren = resolveVNodesFromSlot(vnode)
      ;(nestedVnode as any).children = injectGeneratedChildIds(nestedChildren, [...path, sectionKey])
      injected.push(nestedVnode)
    } else {
      injected.push(vnode)
    }
  }
  return injected
}

function buildCollection(
  vnodes: VNodeChild,
  parentKey: Key | null = null,
  level = 0,
  path: Array<Key | number> = [],
): CollectionWalkResult {
  const nodes: CollectionNode<any>[] = []
  const rendered: VNode[] = []
  const map = new Map<Key, VNode>()
  let index = 0
  for (const vnode of flatten(vnodes as any)) {
    const name = getComponentName(vnode)
    const props: any = vnode.props || {}
    if (name === 'Collection') {
      const children =
        typeof vnode.children === 'object' && vnode.children && 'default' in (vnode.children as any)
          ? ((vnode.children as any).default as any)
          : (vnode.children as any)
      const items = props.items as any[] | undefined
      void props.dependencies
      const childVNodes =
        items && Array.isArray(items) && items.length > 0
          ? items.flatMap((item: any) => flatten(children?.({item}) ?? []))
          : flatten(typeof children === 'function' ? (children() ?? []) : children)
      const sub = buildCollection(childVNodes, parentKey, level, path)
      nodes.push(...sub.nodes)
      rendered.push(...sub.rendered)
      for (const [k, v] of sub.map) map.set(k, v)
      continue
    }
    if (name === 'GridListLoadMoreItem') {
      rendered.push(vnode)
      continue
    }
    if (name === 'GridListSection' || props['data-section'] != null) {
      const key = (props.id ?? null) as Key | null
      const sectionKey = key ?? genKey('section', ...path, index)
      const childSlotVNodes = resolveVNodesFromSlot(vnode)
      const childPath = [...path, sectionKey]
      const childResult = buildCollection(childSlotVNodes, sectionKey, level + 1, childPath)
      const sectionVnode = cloneVNode(vnode, {id: sectionKey})
      const children = vnode.children
      const isScoped =
        typeof children === 'object' &&
        children &&
        !Array.isArray(children) &&
        'default' in (children as any)
      if (isScoped) {
        const originalSlot = (children as any).default
        ;(sectionVnode as any).children = {
          ...(children as any),
          default: (...args: any[]) => {
            const result = originalSlot(...args)
            const arr = flatten(result)
            let i = 0
            return arr.map((child: any) => {
              const childName = getComponentName(child)
              const childProps = child?.props || {}
              if (childName === 'GridListItem') {
                const childKey = (childProps.id ?? null) ?? genKey('item', ...childPath, i)
                i += 1
                return childProps.id ? child : cloneVNode(child, {id: childKey})
              }
              return child
            })
          },
        }
      } else {
        ;(sectionVnode as any).children = injectGeneratedChildIds(childSlotVNodes, childPath)
      }
      map.set(sectionKey, sectionVnode)
      for (const [k, v] of childResult.map) map.set(k, v)
      nodes.push({
        key: sectionKey,
        parentKey,
        type: 'section',
        value: props.value ?? {key: sectionKey, 'aria-label': props['aria-label']},
        props: {...props},
        index: index++,
        level,
        hasChildNodes: true,
        childNodes: childResult.nodes,
        textValue: props.textValue || getTextContent(flatten(childSlotVNodes)),
        'aria-label': props['aria-label'],
      })
      rendered.push(sectionVnode)
      continue
    }
    if (name === 'GridListItem') {
      const key = (props.id ?? null) as Key | null
      const resolvedKey = key ?? genKey('item', ...path, index)
      const itemVNode = key ? vnode : cloneVNode(vnode, {id: resolvedKey})
      rendered.push(itemVNode)
      map.set(resolvedKey, itemVNode)
      nodes.push({
        key: resolvedKey,
        parentKey,
        type: 'item',
        value: props.value ?? {key: resolvedKey},
        props: {
          ...props,
          isDisabled: !!props.isDisabled,
          href: props.href,
          target: props.target,
          rel: props.rel,
          download: props.download,
          onAction: props.onAction,
        },
        index: index++,
        level,
        hasChildNodes: false,
        textValue: props.textValue || getTextContent(flatten(resolveVNodesFromSlot(vnode))),
        'aria-label': props['aria-label'],
      })
      continue
    }
    if (name === 'GridListHeader') {
      rendered.push(vnode)
      continue
    }
    rendered.push(vnode)
  }
  return {nodes, rendered, map}
}

function buildNodesFromDynamicItems<T>(
  items: any[] | undefined,
  parentKey: Key | null = null,
  level = 0,
): CollectionNode<T>[] {
  const nodes: CollectionNode<T>[] = []
  if (!items) return nodes
  let index = 0
  for (const item of items) {
    const isSection =
      item && (item.type === 'section' || Array.isArray(item.items) || Array.isArray(item.children))
    if (isSection) {
      const key = item.key ?? item.id ?? genKey('section', index)
      const childItems = item.items ?? item.children ?? []
      const childNodes = buildNodesFromDynamicItems<unknown>(childItems, key, level + 1)
      nodes.push({
        key,
        parentKey,
        type: 'section',
        value: item,
        props: {'aria-label': item['aria-label'] ?? item.ariaLabel, title: item.title ?? item.name},
        index: index++,
        level,
        hasChildNodes: true,
        childNodes,
        textValue: item.textValue ?? (typeof item.title === 'string' ? item.title : undefined),
        'aria-label': item['aria-label'] ?? item.ariaLabel,
      } as any)
    } else {
      const key = item?.key ?? item?.id ?? item ?? genKey('item', index)
      const textValue = item?.textValue ?? (typeof item === 'string' ? item : item?.name)
      nodes.push({
        key,
        parentKey,
        type: 'item',
        value: item,
        props: {
          isDisabled: !!item?.isDisabled,
          href: item?.href,
          target: item?.target,
          rel: item?.rel,
        },
        index: index++,
        level,
        hasChildNodes: false,
        textValue,
      } as any)
    }
  }
  return nodes
}

export const GridList = defineComponent({
  name: 'GridList',
  inheritAttrs: false,
  props: {
    selectionMode: {type: String as PropType<'none' | 'single' | 'multiple'>, default: undefined},
    selectionBehavior: {type: String as PropType<'toggle' | 'replace'>, default: undefined},
    selectedKeys: {type: null as unknown as PropType<Selection | undefined>, default: undefined},
    defaultSelectedKeys: {
      type: null as unknown as PropType<Selection | Iterable<Key> | undefined>,
      default: undefined,
    },
    disabledKeys: {type: null as unknown as PropType<Iterable<Key> | undefined>, default: undefined},
    disabledBehavior: {type: String as PropType<'all' | 'selection'>, default: undefined},
    disallowEmptySelection: {type: Boolean, default: undefined},
    orientation: {type: String as PropType<'vertical' | 'horizontal'>, default: undefined},
    layout: {type: String as PropType<'stack' | 'grid'>, default: undefined},
    autoFocus: {type: [Boolean, String] as PropType<boolean | 'first' | 'last' | undefined>, default: undefined},
    shouldFocusWrap: {type: Boolean, default: undefined},
    shouldSelectOnPressUp: {type: Boolean, default: undefined},
    escapeKeyBehavior: {type: String as PropType<'clearSelection' | 'none'>, default: undefined},
    disallowTypeAhead: {type: Boolean, default: undefined},
    keyboardNavigationBehavior: {type: String as PropType<'arrow' | 'tab'>, default: undefined},
    linkBehavior: {type: String as PropType<'action' | 'selection' | 'override'>, default: undefined},
    items: {type: Array as PropType<any[]>, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    renderEmptyState: {type: Function as PropType<((props: any) => any) | undefined>, default: undefined},
    onAction: {type: Function as PropType<((key: Key) => void) | undefined>, default: undefined},
    className: {type: null as unknown as PropType<GridListProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<GridListProps['style']>, default: undefined},
    UNSTABLE_focusOnEntry: {type: String as PropType<'first' | 'last' | undefined>, default: undefined},
  },
  emits: ['selectionchange', 'action'],
  setup(props, {slots, attrs, emit}) {
    const providedState = inject(ListStateContextKey, null)
    const injectedRaw = inject(GridListContextKey, null)
    const slotValue = () => {
      if (props.slot !== undefined) return props.slot
      return (attrs.slot as string | null | undefined)
    }
    const resolved = () => {
      const source = (isRef(injectedRaw) ? injectedRaw.value : injectedRaw) as Record<string, any> | null
      return readSlotContext(source, slotValue())
    }

    const listRef = ref<HTMLElement | null>(null)
    const pickLocal = <T,>(name: string, fallback?: T): T | undefined => {
      if ((props as any)[name] !== undefined) return (props as any)[name] as T
      const ctx = resolved()
      if (ctx && ctx[name] !== undefined) return ctx[name] as T
      return fallback
    }

    const selectionMode = computed(
      () => (pickLocal<'none' | 'single' | 'multiple'>('selectionMode', 'none') ?? 'none') as any,
    )
    const selectionBehavior = computed(
      () => (pickLocal<'toggle' | 'replace'>('selectionBehavior', 'toggle') ?? 'toggle') as any,
    )
    const layout = computed(() => (pickLocal<'stack' | 'grid'>('layout', 'stack') ?? 'stack') as any)
    const orientation = computed(
      () => (pickLocal<'vertical' | 'horizontal'>('orientation', 'vertical') ?? 'vertical') as any,
    )
    const keyboardNavigationBehavior = computed(() => {
      const layoutValue = layout.value
      if (layoutValue === 'grid') return 'tab' as const
      return (pickLocal<'arrow' | 'tab'>('keyboardNavigationBehavior', 'arrow') ?? 'arrow') as any
    })

    const effectiveItems = computed<any[] | undefined>(() => {
      if (props.items !== undefined) return props.items
      return resolved()?.items as any[] | undefined
    })

    const slotVNodes = (): VNode[] => {
      try {
        return flatten(slots.default?.() ?? [])
      } catch {
        return []
      }
    }

    const nodes = computed(() => {
      if (providedState) return null
      if (effectiveItems.value) return buildNodesFromDynamicItems(effectiveItems.value)
      return buildCollection(slotVNodes(), null, 0).nodes
    })

    const localState = providedState
      ? null
      : useListState({
          nodes: () => nodes.value ?? [],
          selectionMode: () => selectionMode.value,
          selectionBehavior: () => selectionBehavior.value,
          selectedKeys: () => props.selectedKeys,
          defaultSelectedKeys: () => props.defaultSelectedKeys as any,
          disabledKeys: () => props.disabledKeys ?? pickLocal('disabledKeys'),
          disabledBehavior: () => pickLocal('disabledBehavior', 'all'),
          disallowEmptySelection: () => !!pickLocal('disallowEmptySelection', false),
          onSelectionChange: (sel: Selection) => emit('selectionchange', sel),
        } as any)

    const state = (providedState ?? localState)!

    provide(ListStateContextKey, state as any)

    const {gridProps} = useGridList(
      {
        id: () => pickLocal<string>('id') ?? (attrs.id as string | undefined),
        'aria-label': () =>
          readAriaProp(props, attrs as any, resolved(), 'aria-label') as any,
        'aria-labelledby': () =>
          readAriaProp(props, attrs as any, resolved(), 'aria-labelledby') as any,
        'aria-describedby': () =>
          readAriaProp(props, attrs as any, resolved(), 'aria-describedby') as any,
        'aria-details': () =>
          readAriaProp(props, attrs as any, resolved(), 'aria-details') as any,
        selectionMode: () => selectionMode.value,
        selectionBehavior: () => selectionBehavior.value,
        orientation: () => orientation.value,
        layout: () => layout.value,
        autoFocus: () => pickLocal('autoFocus', false),
        shouldFocusWrap: () => !!pickLocal('shouldFocusWrap', false),
        shouldSelectOnPressUp: () => !!pickLocal('shouldSelectOnPressUp', false),
        escapeKeyBehavior: () => pickLocal('escapeKeyBehavior', 'clearSelection'),
        disallowTypeAhead: () => !!pickLocal('disallowTypeAhead', false),
        keyboardNavigationBehavior: () => keyboardNavigationBehavior.value,
        linkBehavior: () => pickLocal('linkBehavior', 'action'),
        disabledBehavior: () => pickLocal('disabledBehavior', 'all'),
        UNSTABLE_focusOnEntry: () => pickLocal('UNSTABLE_focusOnEntry'),
        onAction: (key: Key) => {
          const action = props.onAction ?? resolved()?.onAction
          action?.(key)
          emit('action', key)
        },
      } as any,
      state as any,
      listRef,
    )

    const renderDynamic = (): VNode[] => {
      const items = effectiveItems.value ?? []
      const out: VNode[] = []
      for (const item of items) {
        const isSection =
          item &&
          (item.type === 'section' || Array.isArray(item.items) || Array.isArray(item.children))
        if (isSection) {
          const key = item.key ?? item.id ?? genKey('section', items.indexOf(item))
          const childItems = item.items ?? item.children ?? []
          out.push(
            h(
              GridListSection as any,
              {
                id: key,
                'aria-label': item['aria-label'] ?? item.ariaLabel,
              },
              {
                default: () => [
                  item.title || item.name
                    ? h(GridListHeader as any, {}, () => item.title ?? item.name)
                    : null,
                  ...childItems.map((child: any) =>
                    slots.default ? slots.default({item: child}) : null,
                  ),
                ],
              },
            ),
          )
        } else {
          const vnode = slots.default
            ? flatten(slots.default({item}) as unknown as VNodeChild)[0] ?? null
            : null
          const vnodeKey = item?.key ?? item?.id ?? item ?? genKey('item', items.indexOf(item))
          if (vnode) {
            out.push((vnode as any)?.props?.id ? vnode : cloneVNode(vnode, {id: vnodeKey}))
          }
        }
      }
      return out
    }

    const renderChildren = (): VNode[] => {
      if (effectiveItems.value) return renderDynamic()
      return buildCollection(slotVNodes(), null, 0).rendered
    }

    const instance = getCurrentInstance()
    let mountedEl: Element | null = null
    let boundContextRef: unknown
    let boundContextEl: Element | null = null
    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    function releaseContextRef() {
      if (boundContextRef == null) return
      assignRefIfCurrent(boundContextRef, null, boundContextEl)
      boundContextRef = undefined
      boundContextEl = null
    }
    function syncContextRef(el: Element | null) {
      const next = readContextRef(resolved())
      if (next !== boundContextRef) {
        releaseContextRef()
        boundContextRef = next
      }
      if (next != null) {
        assignRef(next, el)
        boundContextEl = el
      }
    }
    onMounted(() => {
      assignRef(externalRef(), listRef.value)
      syncContextRef(listRef.value)
    })
    onUpdated(() => {
      assignRef(externalRef(), listRef.value)
      syncContextRef(listRef.value)
    })
    onUnmounted(() => {
      releaseContextRef()
      assignRefIfCurrent(externalRef(), null, mountedEl)
      listRef.value = null
      mountedEl = null
    })

    return () => {
      const ctx = resolved()
      readContextRef(ctx)
      const isEmpty = state.collection.value.size === 0
      const isFocused = state.selectionManager.isFocused
      // Approximate focus-visible from focused + keyboard modality via data attrs on children;
      // root uses focused state for data-focused.
      const values: GridListRenderProps = {
        isEmpty,
        isFocused,
        isFocusVisible: isFocused,
        layout: layout.value,
        orientation: orientation.value,
        state,
      }
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as any),
        values,
        'react-aria-GridList',
      )
      const style = mergeRenderStyle(ctx?.style, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })

      const bag = mergeProps(
        domFrom(ctx),
        domFrom(attrs as any),
        bindDom(gridProps),
        {
          ref: (el: Element | null) => {
            listRef.value = el as HTMLElement | null
            if (el) mountedEl = el
            syncContextRef(el)
          },
          slot: props.slot || undefined,
          class: className ?? 'react-aria-GridList',
          style,
          'data-empty': isEmpty ? 'true' : undefined,
          'data-focused': isFocused ? 'true' : undefined,
          'data-layout': layout.value,
          'data-orientation': orientation.value,
          ...toHeroDataAttrs({focused: isFocused, focusVisible: isFocused}),
        },
      )

      // Materialize live ARIA for Vue patching.
      for (const key of [
        'aria-label',
        'aria-labelledby',
        'aria-describedby',
        'aria-details',
        'aria-multiselectable',
        'tabIndex',
        'id',
      ]) {
        const v = gridProps[key]
        if (v == null) delete bag[key]
        else bag[key] = v
      }

      const children: VNode[] = []
      if (isEmpty) {
        if (slots.empty) children.push(...flatten(slots.empty(values) as any))
        else if (props.renderEmptyState) {
          const content = props.renderEmptyState(values)
          children.push(
            h('div', {role: 'row', 'aria-rowindex': 1, style: {display: 'contents'}}, [
              h('div', {role: 'gridcell', style: {display: 'contents'}}, [content as any]),
            ]),
          )
        }
      } else {
        children.push(...renderChildren())
      }

      return h('div', bag, children)
    }
  },
})

export {
  GridListItem,
  GridListSection,
  GridListHeader,
  GridListLoadMoreItem,
  CollectionComponent as Collection,
}
export {GridListContextKey as GridListContext, GridListHeaderContextKey as GridListHeaderContext}
export {ListStateContextKey as ListStateContext}
export type {GridListItemProps, GridListItemRenderProps} from './GridListItem'
export type {GridListSectionProps, GridListHeaderProps} from './GridListSection'
export type {GridListLoadMoreItemProps} from './GridListLoadMoreItem'
