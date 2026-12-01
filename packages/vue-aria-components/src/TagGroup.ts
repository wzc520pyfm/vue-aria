/*
 * Port of `TagGroup` / `TagList` from
 * `packages/react-aria-components/src/TagGroup.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 *
 * Intentional omissions for this slice: SelectionIndicator / SharedElement,
 * Autocomplete / filtered list state, RouterProvider / full Link,
 * dom.div / render customization, data-rac. No TagSection.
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
  cloneVNode,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue'
import {mergeProps, toHeroDataAttrs, useFocusVisible} from 'vue-aria'
import {useTagGroup} from 'vue-aria/useTagGroup'
import {useListState} from 'vue-stately/useListState'
import type {CollectionNode, Key} from 'vue-stately/useListState'
import type {Selection} from 'vue-stately/useMultipleSelectionState'
import {Collection as CollectionComponent} from './Collection'
import {
  LabelContextKey,
  ListStateContextKey,
  TextContextKey,
} from './context'
import {TagGroupContextKey, TagListContextKey} from './tagGroupContext'
import {Tag} from './Tag'
import {
  assignRef,
  assignRefIfCurrent,
  bindDom,
  domFrom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  readAriaProp,
  readContextRef,
  readSlotContext,
} from './toolbarDom'

export interface TagGroupProps {
  selectionMode?: 'none' | 'single' | 'multiple'
  selectionBehavior?: 'toggle' | 'replace'
  selectedKeys?: Selection
  defaultSelectedKeys?: Selection | Iterable<Key>
  disabledKeys?: Iterable<Key>
  disallowEmptySelection?: boolean
  shouldSelectOnPressUp?: boolean
  escapeKeyBehavior?: 'clearSelection' | 'none'
  items?: any[]
  id?: string
  slot?: string | null
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  onAction?: (key: Key) => void
  onRemove?: (keys: Set<Key>) => void
  className?: string | ((values: {defaultClassName?: string}) => string)
  style?: string | Record<string, any>
}

export interface TagListRenderProps {
  isEmpty: boolean
  isFocused: boolean
  isFocusVisible: boolean
  state: any
}

export interface TagListProps {
  items?: any[]
  renderEmptyState?: (props: TagListRenderProps) => any
  className?: string | ((values: TagListRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: TagListRenderProps & {defaultStyle: Record<string, any>}) => any)
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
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

function detectLabel(vnodes: VNode[]): boolean {
  for (const vnode of vnodes) {
    if (getComponentName(vnode) === 'Label') return true
  }
  return false
}

interface CollectionWalkResult {
  nodes: CollectionNode<any>[]
  rendered: VNode[]
}

function buildCollection(
  vnodes: VNodeChild,
  parentKey: Key | null = null,
  level = 0,
  path: Array<Key | number> = [],
): CollectionWalkResult {
  const nodes: CollectionNode<any>[] = []
  const rendered: VNode[] = []
  let index = 0
  for (const vnode of flatten(vnodes as any)) {
    const name = getComponentName(vnode)
    const props: any = vnode.props || {}
    if (name === 'TagList' || name === 'Collection') {
      const children =
        typeof vnode.children === 'object' && vnode.children && 'default' in (vnode.children as any)
          ? ((vnode.children as any).default as any)
          : (vnode.children as any)
      const items = props.items as any[] | undefined
      const childVNodes =
        items && Array.isArray(items) && items.length > 0
          ? items.flatMap((item: any) => flatten(children?.({item}) ?? []))
          : flatten(typeof children === 'function' ? (children() ?? []) : children)
      const sub = buildCollection(childVNodes, parentKey, level, path)
      nodes.push(...sub.nodes)
      rendered.push(...sub.rendered)
      continue
    }
    if (name === 'Tag' || name === 'Label' || name === 'Text' || name === 'Button') {
      if (name !== 'Tag') {
        rendered.push(vnode)
        continue
      }
      const key = (props.id ?? null) as Key | null
      const resolvedKey = key ?? genKey('item', ...path, index)
      const itemVNode = key ? vnode : cloneVNode(vnode, {id: resolvedKey})
      rendered.push(itemVNode)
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
    // Walk unknown wrappers (e.g. fragments already flattened).
    const nested = resolveVNodesFromSlot(vnode)
    if (nested.length) {
      const sub = buildCollection(nested, parentKey, level, path)
      nodes.push(...sub.nodes)
      rendered.push(...sub.rendered)
    } else {
      rendered.push(vnode)
    }
  }
  return {nodes, rendered}
}

function buildNodesFromDynamicItems(items: any[] | undefined): CollectionNode<any>[] {
  const nodes: CollectionNode<any>[] = []
  if (!items) return nodes
  let index = 0
  for (const item of items) {
    const key = item?.key ?? item?.id ?? item ?? genKey('item', index)
    const textValue = item?.textValue ?? (typeof item === 'string' ? item : item?.name ?? item?.label)
    nodes.push({
      key,
      parentKey: null,
      type: 'item',
      value: item,
      props: {
        isDisabled: !!item?.isDisabled,
        href: item?.href,
        target: item?.target,
        rel: item?.rel,
      },
      index: index++,
      level: 0,
      hasChildNodes: false,
      textValue,
    } as any)
  }
  return nodes
}

export const TagGroup = defineComponent({
  name: 'TagGroup',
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
    disallowEmptySelection: {type: Boolean, default: undefined},
    shouldSelectOnPressUp: {type: Boolean, default: undefined},
    escapeKeyBehavior: {type: String as PropType<'clearSelection' | 'none'>, default: undefined},
    items: {type: Array as PropType<any[]>, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    onAction: {type: Function as PropType<((key: Key) => void) | undefined>, default: undefined},
    onRemove: {type: Function as PropType<((keys: Set<Key>) => void) | undefined>, default: undefined},
    className: {type: null as unknown as PropType<TagGroupProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<TagGroupProps['style']>, default: undefined},
  },
  emits: ['selectionchange', 'action', 'remove'],
  setup(props, {slots, attrs, emit}) {
    const injectedRaw = inject(TagGroupContextKey, null)
    const slotValue = () => {
      if (props.slot !== undefined) return props.slot
      return attrs.slot as string | null | undefined
    }
    const resolved = () => {
      const source = (isRef(injectedRaw) ? injectedRaw.value : injectedRaw) as Record<string, any> | null
      return readSlotContext(source, slotValue())
    }

    // Null ListState while collecting so nested TagList acts as a Collection pass-through.
    provide(ListStateContextKey, null)

    const tagListRef = ref<HTMLElement | null>(null)
    const labelRef = ref<HTMLElement | null>(null)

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

    const slotVNodes = (): VNode[] => {
      try {
        return flatten(slots.default?.() ?? [])
      } catch {
        return []
      }
    }

    const tagListItems = computed(() => {
      if (props.items !== undefined) return props.items
      for (const vnode of slotVNodes()) {
        if (getComponentName(vnode) === 'TagList') {
          const p: any = vnode.props || {}
          if (p.items) return p.items as any[]
        }
      }
      return undefined
    })

    const nodes = computed(() => {
      if (tagListItems.value) return buildNodesFromDynamicItems(tagListItems.value)
      return buildCollection(slotVNodes()).nodes
    })

    const hasVisibleLabel = computed(() => detectLabel(slotVNodes()))

    const state = useListState({
      nodes: () => nodes.value ?? [],
      selectionMode: () => selectionMode.value,
      selectionBehavior: () => selectionBehavior.value,
      selectedKeys: () => props.selectedKeys,
      defaultSelectedKeys: () => props.defaultSelectedKeys as any,
      disabledKeys: () => props.disabledKeys ?? pickLocal('disabledKeys'),
      disallowEmptySelection: () => !!pickLocal('disallowEmptySelection', false),
      onSelectionChange: (sel: Selection) => emit('selectionchange', sel),
    } as any)

    const onRemove = (keys: Set<Key>) => {
      const handler = props.onRemove ?? resolved()?.onRemove
      handler?.(keys)
      emit('remove', keys)
    }

    const {gridProps, labelProps, descriptionProps, errorMessageProps} = useTagGroup(
      {
        id: () => pickLocal<string>('id') ?? (attrs.id as string | undefined),
        'aria-label': () =>
          readAriaProp(props, attrs as any, resolved(), 'aria-label') as any,
        'aria-labelledby': () => {
          const fromProp = readAriaProp(props, attrs as any, resolved(), 'aria-labelledby') as
            | string
            | undefined
          if (fromProp) return fromProp
          // Visible Label supplies labelling via useField when label is set.
          return undefined
        },
        'aria-describedby': () =>
          readAriaProp(props, attrs as any, resolved(), 'aria-describedby') as any,
        label: () => (hasVisibleLabel.value ? true : undefined),
        selectionMode: () => selectionMode.value,
        selectionBehavior: () => selectionBehavior.value,
        shouldSelectOnPressUp: () => !!pickLocal('shouldSelectOnPressUp', false),
        escapeKeyBehavior: () => pickLocal('escapeKeyBehavior', 'clearSelection'),
        disallowEmptySelection: () => !!pickLocal('disallowEmptySelection', false),
        disabledKeys: () => props.disabledKeys ?? pickLocal('disabledKeys'),
        onRemove,
        // Only wire list-level onAction when the user provided one (or context).
        // A permanent wrapper would make every Tag "hasAction" and steal first
        // selection clicks / hover interactivity (official only passes when set).
        onAction:
          props.onAction || resolved()?.onAction
            ? (key: Key) => {
                const action = props.onAction ?? resolved()?.onAction
                action?.(key)
                emit('action', key)
              }
            : undefined,
      } as any,
      state as any,
      tagListRef,
    )

    // Provide contexts — TagListContext carries grid props + the shared list ref.
    const tagListContext = {
      get role() {
        return gridProps.role
      },
      get id() {
        return gridProps.id
      },
      get tabIndex() {
        return gridProps.tabIndex
      },
      get 'aria-label'() {
        return gridProps['aria-label']
      },
      get 'aria-labelledby'() {
        return gridProps['aria-labelledby']
      },
      get 'aria-describedby'() {
        return gridProps['aria-describedby']
      },
      get 'aria-multiselectable'() {
        return gridProps['aria-multiselectable']
      },
      get 'aria-live'() {
        return gridProps['aria-live']
      },
      get 'aria-atomic'() {
        return gridProps['aria-atomic']
      },
      get 'aria-relevant'() {
        return gridProps['aria-relevant']
      },
      onKeyDown: (...args: any[]) => gridProps.onKeyDown?.(...args),
      onKeydown: (...args: any[]) => gridProps.onKeydown?.(...args),
      onFocus: (...args: any[]) => gridProps.onFocus?.(...args),
      onBlur: (...args: any[]) => gridProps.onBlur?.(...args),
      onFocusin: (...args: any[]) => gridProps.onFocusin?.(...args),
      onFocusout: (...args: any[]) => gridProps.onFocusout?.(...args),
      ref: tagListRef,
    }

    provide(ListStateContextKey, state as any)
    provide(TagListContextKey, tagListContext)
    provide(LabelContextKey, {
      ...labelProps,
      elementType: 'span',
      ref: labelRef,
    })
    provide(TextContextKey, {
      slots: {
        description: descriptionProps,
        errorMessage: errorMessageProps,
      },
    })

    const instance = getCurrentInstance()
    let mountedEl: Element | null = null
    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    const groupRef = ref<HTMLElement | null>(null)
    onMounted(() => assignRef(externalRef(), groupRef.value))
    onUpdated(() => assignRef(externalRef(), groupRef.value))
    onUnmounted(() => {
      assignRefIfCurrent(externalRef(), null, mountedEl)
      groupRef.value = null
      mountedEl = null
    })

    return () => {
      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as any),
        {defaultClassName: 'react-aria-TagGroup'},
        'react-aria-TagGroup',
      )
      const bag = mergeProps(domFrom(ctx), domFrom(attrs as any), {
        ref: (el: Element | null) => {
          groupRef.value = el as HTMLElement | null
          if (el) mountedEl = el
        },
        slot: props.slot || undefined,
        class: className ?? 'react-aria-TagGroup',
        style: props.style ?? (attrs as any).style ?? ctx?.style,
        id: props.id ?? (attrs as any).id,
      })

      return h('div', bag, slots.default?.())
    }
  },
})

export const TagList = defineComponent({
  name: 'TagList',
  inheritAttrs: false,
  props: {
    items: {type: Array as PropType<any[]>, default: undefined},
    renderEmptyState: {type: Function as PropType<((props: any) => any) | undefined>, default: undefined},
    className: {type: null as unknown as PropType<TagListProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<TagListProps['style']>, default: undefined},
    id: {type: String, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state = inject(ListStateContextKey, null)
    const tagListCtx = inject(TagListContextKey, null)

    // During collection building TagGroup provides null ListState — act as Collection.
    if (!state) {
      return () =>
        h(
          CollectionComponent as any,
          {items: props.items},
          {default: (slotProps: any) => slots.default?.(slotProps)},
        )
    }

    const listRef = ref<HTMLElement | null>(null)
    const focusVisible = useFocusVisible()

    const instance = getCurrentInstance()
    let boundContextRef: unknown
    let boundContextEl: Element | null = null
    let mountedEl: Element | null = null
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
      const next = tagListCtx ? readContextRef(tagListCtx) : undefined
      if (next !== boundContextRef) {
        releaseContextRef()
        boundContextRef = next
      }
      if (next != null) {
        assignRef(next, el)
        boundContextEl = el
      }
      // Keep the hook's tagListRef in sync.
      if (tagListCtx && 'ref' in tagListCtx) {
        const r = (tagListCtx as any).ref
        if (r && typeof r === 'object' && 'value' in r) r.value = el
      }
      listRef.value = el as HTMLElement | null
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

    const renderDynamic = (): VNode[] => {
      const items = props.items ?? []
      const out: VNode[] = []
      for (const item of items) {
        const vnode = slots.default
          ? flatten(slots.default({item}) as unknown as VNodeChild)[0] ?? null
          : null
        const vnodeKey = item?.key ?? item?.id ?? item ?? genKey('item', items.indexOf(item))
        if (vnode) {
          out.push((vnode as any)?.props?.id ? vnode : cloneVNode(vnode, {id: vnodeKey}))
        }
      }
      return out
    }

    return () => {
      const isEmpty = state.collection.value.size === 0
      const isFocused = state.selectionManager.isFocused
      const isFocusVisible = isFocused && focusVisible.isFocusVisible.value
      const values: TagListRenderProps = {
        isEmpty,
        isFocused,
        isFocusVisible,
        state,
      }
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        values,
        'react-aria-TagList',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })

      const bag = mergeProps(
        domFrom(attrs as any),
        tagListCtx ? bindDom(tagListCtx) : {},
        {
          ref: (el: Element | null) => {
            if (el) mountedEl = el
            syncContextRef(el)
          },
          class: className ?? 'react-aria-TagList',
          style,
          'data-empty': isEmpty ? 'true' : undefined,
          'data-focused': isFocused ? 'true' : undefined,
          'data-focus-visible': isFocusVisible ? 'true' : undefined,
          ...toHeroDataAttrs({focused: isFocused, focusVisible: isFocusVisible}),
        },
      )

      // Materialize live ARIA from TagListContext / gridProps.
      if (tagListCtx) {
        for (const key of [
          'role',
          'id',
          'tabIndex',
          'aria-label',
          'aria-labelledby',
          'aria-describedby',
          'aria-multiselectable',
          'aria-live',
          'aria-atomic',
          'aria-relevant',
        ]) {
          const v = (tagListCtx as any)[key]
          if (v == null) delete bag[key]
          else bag[key] = v
        }
      }

      const children: VNode[] = []
      if (isEmpty) {
        if (props.renderEmptyState) {
          const content = props.renderEmptyState(values)
          children.push(content as any)
        } else if (slots.empty) {
          children.push(...flatten(slots.empty(values) as any))
        }
      } else if (props.items) {
        children.push(...renderDynamic())
      } else {
        children.push(...flatten(slots.default?.() ?? []))
      }

      return h('div', bag, children)
    }
  },
})

export {Tag}
export type {TagProps, TagRenderProps} from './Tag'
export {TagGroupContextKey as TagGroupContext, TagListContextKey as TagListContext}
export {ListStateContextKey as ListStateContext}
export {CollectionComponent as Collection}
