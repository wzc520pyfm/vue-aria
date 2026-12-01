/**
 * Port of `react-aria-components` `Tabs`
 * (`packages/react-aria-components/src/Tabs.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Selection / keyboard navigation core only — no
 * SelectionIndicator, SharedElementTransition, or enter/exit size animation.
 */

import {
  Fragment,
  cloneVNode,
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
  shallowRef,
  watchEffect,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue'
import {mergeProps, useFocusVisible, useFocusWithin, useHover, useTab, useTabList, useTabPanel} from 'vue-aria'
import {useTabListState, type TabListState} from 'vue-stately/useTabListState'
import type {CollectionNode, Key} from 'vue-stately/useListState'
import {Collection} from './Collection'
import {CollectionContextKey} from './context'
import {TabsContextKey, TabListStateContextKey} from './tabsContext'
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

export {TabsContextKey as TabsContext}
export {TabListStateContextKey as TabListStateContext}

export type Orientation = 'horizontal' | 'vertical'

export interface TabsRenderProps {
  /**
   * The orientation of the tabs.
   * @selector [data-orientation="horizontal | vertical"]
   */
  orientation: Orientation
}

export interface TabsProps {
  orientation?: Orientation
  keyboardActivation?: 'automatic' | 'manual'
  isDisabled?: boolean
  selectedKey?: Key | null
  defaultSelectedKey?: Key | null
  disabledKeys?: Iterable<Key>
  onSelectionChange?: (key: Key) => void
  onSelectionchange?: (key: Key) => void
  id?: string
  slot?: string | null
  className?: string | ((values: TabsRenderProps & {isFocusWithin?: boolean; isFocusVisible?: boolean; defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: TabsRenderProps & {isFocusWithin?: boolean; isFocusVisible?: boolean; defaultStyle: Record<string, any>}) => string | Record<string, any> | null | undefined)
  'aria-label'?: string | null
  'aria-labelledby'?: string | null
  'aria-describedby'?: string | null
  'aria-details'?: string | null
}

export interface TabListRenderProps {
  orientation: Orientation
  state: TabListState<unknown>
}

export interface TabListProps {
  items?: unknown[]
  dependencies?: unknown[]
  className?: string | ((values: TabListRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: TabListRenderProps & {defaultStyle: Record<string, any>}) => string | Record<string, any> | null | undefined)
  'aria-label'?: string | null
  'aria-labelledby'?: string | null
  'aria-describedby'?: string | null
  'aria-details'?: string | null
}

export interface TabRenderProps {
  isHovered: boolean
  isPressed: boolean
  isSelected: boolean
  isFocused: boolean
  isFocusVisible: boolean
  isDisabled: boolean
}

export interface TabProps {
  id?: Key
  isDisabled?: boolean
  textValue?: string
  href?: string
  target?: string
  rel?: string
  download?: string | boolean
  shouldSelectOnPressUp?: boolean
  className?: string | ((values: TabRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: TabRenderProps & {defaultStyle: Record<string, any>}) => string | Record<string, any> | null | undefined)
  'aria-label'?: string | null
  'aria-labelledby'?: string | null
  'aria-describedby'?: string | null
  'aria-details'?: string | null
  onPress?: (...args: any[]) => void
  onPressStart?: (...args: any[]) => void
  onPressEnd?: (...args: any[]) => void
  onPressUp?: (...args: any[]) => void
  onPressChange?: (...args: any[]) => void
  onHoverStart?: (...args: any[]) => void
  onHoverEnd?: (...args: any[]) => void
  onHoverChange?: (...args: any[]) => void
  onFocus?: (...args: any[]) => void
  onBlur?: (...args: any[]) => void
  onFocusChange?: (...args: any[]) => void
}

export interface TabPanelRenderProps {
  isFocused: boolean
  isFocusVisible: boolean
  isInert: boolean
  state: TabListState<unknown>
}

export interface TabPanelProps {
  id?: Key
  shouldForceMount?: boolean
  className?: string | ((values: TabPanelRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: TabPanelRenderProps & {defaultStyle: Record<string, any>}) => string | Record<string, any> | null | undefined)
  'aria-label'?: string | null
  'aria-labelledby'?: string | null
  'aria-describedby'?: string | null
  'aria-details'?: string | null
}

export interface TabPanelsProps {
  items?: unknown[]
  dependencies?: unknown[]
  className?: string
  style?: string | Record<string, any>
  'aria-label'?: string | null
  'aria-labelledby'?: string | null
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

function resolveVNodesFromSlot(vnode: VNode, slotArgs?: Record<string, any>): VNode[] {
  const children = vnode.children
  if (typeof children === 'object' && children && !Array.isArray(children) && 'default' in (children as any)) {
    const fn = (children as any).default
    if (typeof fn !== 'function') return []
    try {
      return flatten(fn(slotArgs ?? ({} as any)) ?? [])
    } catch {
      return []
    }
  }
  if (Array.isArray(children)) return flatten(children)
  return []
}

/** Normalize Vue Boolean / kebab props from a raw VNode props bag. */
function readBooleanProp(props: Record<string, any>, camel: string, kebab: string): boolean {
  const value = props[camel] !== undefined ? props[camel] : props[kebab]
  if (value === undefined) return false
  // Vue Boolean shorthand (`is-disabled` with no value) lands as `''`.
  if (value === '' || value === true) return true
  if (value === false) return false
  return !!value
}

function expandItemsSlot(
  children: any,
  items: any[] | undefined,
): VNode[] {
  if (Array.isArray(items)) {
    // Empty arrays must not invoke a per-item slot that destructures `{item}`.
    if (items.length === 0) return []
    return items.flatMap((item: any) => flatten((typeof children === 'function' ? children({item}) : children) ?? []))
  }
  return flatten(typeof children === 'function' ? (children() ?? []) : children)
}

/**
 * Walk Tabs children: only `Tab` / `Collection` Tabs inside `TabList` enter the
 * collection. `TabPanel` / `TabPanels` must not become tab items.
 */
function buildTabCollection(
  vnodes: VNodeChild,
  path: Array<Key | number> = [],
  insideTabList = false,
): {nodes: CollectionNode<any>[]; rendered: VNode[]} {
  const nodes: CollectionNode<any>[] = []
  const rendered: VNode[] = []
  let index = 0

  for (const vnode of flatten(vnodes as any)) {
    const name = getComponentName(vnode)
    const props: any = vnode.props || {}

    if (name === 'TabList') {
      // TabList may itself take `items` + a scoped `{item}` slot. Expand with
      // the same items the render path uses so the keyboard delegate sees keys.
      const listItems = props.items as any[] | undefined
      const slotChildren = typeof vnode.children === 'object' && vnode.children && 'default' in (vnode.children as any)
        ? ((vnode.children as any).default as any)
        : (vnode.children as any)
      void props.dependencies
      const childVNodes = Array.isArray(listItems)
        ? expandItemsSlot(slotChildren, listItems)
        : resolveVNodesFromSlot(vnode)
      const sub = buildTabCollection(childVNodes, path, true)
      nodes.push(...sub.nodes)

      // When `items` drives rendering, TabList wraps Collection itself — leave
      // the scoped slot untouched so Collection can call it with `{item}`.
      if (Array.isArray(listItems)) {
        rendered.push(cloneVNode(vnode, {}, true))
        continue
      }

      // Static TabList: rebuild with injected Tab ids while preserving children.
      const tabListChildren = injectTabIds(childVNodes, path)
      const tabListVnode = cloneVNode(vnode, {}, true)
      const children = vnode.children
      if (typeof children === 'object' && children && !Array.isArray(children) && 'default' in (children as any)) {
        const original = (children as any).default
        ;(tabListVnode as any).children = {
          ...(children as any),
          default: (...args: any[]) => {
            const result = flatten(original?.(...args) ?? [])
            return injectTabIds(result, path)
          },
        }
      } else {
        ;(tabListVnode as any).children = tabListChildren
      }
      rendered.push(tabListVnode)
      continue
    }

    if (name === 'Collection' && insideTabList) {
      const children = typeof vnode.children === 'object' && vnode.children && 'default' in (vnode.children as any)
        ? ((vnode.children as any).default as any)
        : (vnode.children as any)
      const items = props.items as any[] | undefined
      void props.dependencies
      // Any array-valued items (including []) uses the per-item path.
      const childVNodes = expandItemsSlot(children, items)
      const sub = buildTabCollection(childVNodes, path, true)
      nodes.push(...sub.nodes)
      rendered.push(cloneVNode(vnode, {}, true))
      continue
    }

    if (name === 'Tab' && insideTabList) {
      const key = (props.id ?? null) as Key | null
      const resolvedKey = key ?? genKey('item', ...path, index)
      const itemVNode = key ? vnode : cloneVNode(vnode, {id: resolvedKey})
      rendered.push(itemVNode)
      const isDisabled = readBooleanProp(props, 'isDisabled', 'is-disabled')
      nodes.push({
        key: resolvedKey,
        parentKey: null,
        type: 'item',
        value: props.value ?? {key: resolvedKey},
        props: {
          ...props,
          isDisabled,
          href: props.href,
          target: props.target,
          rel: props.rel,
          download: props.download,
        },
        index: index++,
        level: 0,
        hasChildNodes: false,
        textValue: props.textValue || getTextContent(flatten(resolveVNodesFromSlot(vnode))),
        'aria-label': props['aria-label'] ?? props.ariaLabel,
      })
      continue
    }

    // Descend into fragments / unknown wrappers looking for TabList, but never
    // collect TabPanel / TabPanels as tab items.
    if (name === 'TabPanel' || name === 'TabPanels') {
      rendered.push(vnode)
      continue
    }

    if (name == null && (vnode.children != null)) {
      // plain element wrapper — keep as-is but still search? Official CollectionBuilder
      // walks the tree. Descend for TabList.
      const childVNodes = resolveVNodesFromSlot(vnode)
      if (childVNodes.length) {
        const sub = buildTabCollection(childVNodes, path, insideTabList)
        if (sub.nodes.length) {
          nodes.push(...sub.nodes)
          const cloned = cloneVNode(vnode, {}, true)
          ;(cloned as any).children = sub.rendered
          rendered.push(cloned)
          continue
        }
      }
    }

    rendered.push(vnode)
  }

  return {nodes, rendered}
}

function injectTabIds(vnodes: VNode[], path: Array<Key | number>): VNode[] {
  const out: VNode[] = []
  let index = 0
  for (const vnode of vnodes) {
    const name = getComponentName(vnode)
    const props: any = vnode.props || {}
    if (name === 'Tab') {
      const key = (props.id ?? null) as Key | null
      const resolvedKey = key ?? genKey('item', ...path, index)
      index += 1
      out.push(key ? vnode : cloneVNode(vnode, {id: resolvedKey}))
    } else if (name === 'Collection') {
      out.push(vnode)
    } else {
      out.push(vnode)
    }
  }
  return out
}

function callDistinct(fns: Array<((...a: any[]) => void) | undefined>, ...args: any[]) {
  const seen = new Set<Function>()
  for (const fn of fns) {
    if (!fn || seen.has(fn)) continue
    seen.add(fn)
    fn(...args)
  }
}

const tabsPropDefs = {
  orientation: {type: String as PropType<Orientation | undefined>, default: undefined},
  keyboardActivation: {type: String as PropType<'automatic' | 'manual' | undefined>, default: undefined},
  isDisabled: {type: Boolean, default: undefined},
  selectedKey: {type: null as unknown as PropType<Key | null | undefined>, default: undefined},
  defaultSelectedKey: {type: null as unknown as PropType<Key | null | undefined>, default: undefined},
  disabledKeys: {type: null as unknown as PropType<Iterable<Key> | undefined>, default: undefined},
  onSelectionChange: {type: Function as PropType<((key: Key) => void) | undefined>, default: undefined},
  id: {type: String, default: undefined},
  slot: {type: String as PropType<string | null | undefined>, default: undefined},
  className: {type: null as unknown as PropType<TabsProps['className']>, default: undefined},
  style: {type: null as unknown as PropType<TabsProps['style']>, default: undefined},
  'aria-label': {type: String as PropType<string | null | undefined>, default: undefined},
  'aria-labelledby': {type: String as PropType<string | null | undefined>, default: undefined},
  'aria-describedby': {type: String as PropType<string | null | undefined>, default: undefined},
  'aria-details': {type: String as PropType<string | null | undefined>, default: undefined},
}

export const Tabs = defineComponent({
  name: 'Tabs',
  inheritAttrs: false,
  props: tabsPropDefs,
  emits: {
    selectionchange: (_key: Key) => true,
  },
  setup(props, {slots, attrs, emit}) {
    const instance = getCurrentInstance()
    const injected = inject(TabsContextKey, null)
    const slotValue = () => {
      if (props.slot !== undefined) return props.slot
      return (attrs.slot as string | null | undefined)
    }
    const resolved = () => {
      const source = (isRef(injected) ? injected.value : injected) as Record<string, any> | null
      return readSlotContext(source, slotValue())
    }
    const orientation = (): Orientation =>
      pick(props.orientation, resolved(), 'orientation') === 'vertical' ? 'vertical' : 'horizontal'
    const keyboardActivation = () =>
      pick(props.keyboardActivation, resolved(), 'keyboardActivation') === 'manual' ? 'manual' : 'automatic'
    const aria = (name: 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-details') =>
      readAriaProp(props, attrs as Record<string, any>, resolved(), name)

    const rootEl = ref<HTMLElement | null>(null)
    let mountedEl: Element | null = null
    let boundContextRef: unknown
    let boundContextEl: Element | null = null

    // Keep collection nodes in a ref updated during render so slot walking
    // stays inside the render function (avoids Vue's outside-slot warning and
    // keeps the collection in sync with children).
    const collectionNodes = shallowRef<CollectionNode<any>[]>([])

    const state = useTabListState({
      nodes: () => collectionNodes.value,
      selectedKey: () => pick(props.selectedKey, resolved(), 'selectedKey'),
      defaultSelectedKey: () => pick(props.defaultSelectedKey, resolved(), 'defaultSelectedKey'),
      disabledKeys: () => pick(props.disabledKeys, resolved(), 'disabledKeys'),
      isDisabled: () => Boolean(pick(props.isDisabled, resolved(), 'isDisabled')),
      onSelectionChange: (key) => {
        const ctx = resolved()
        props.onSelectionChange?.(key)
        if (ctx?.onSelectionChange && ctx.onSelectionChange !== props.onSelectionChange) {
          ctx.onSelectionChange(key)
        }
        emit('selectionchange', key)
      },
    })

    // Provide Tabs props context (live) + state. TabList reads orientation/keyboardActivation.
    const tabsContext = {
      get orientation() { return orientation() },
      get keyboardActivation() { return keyboardActivation() },
      get isDisabled() { return Boolean(pick(props.isDisabled, resolved(), 'isDisabled')) },
      get selectedKey() { return pick(props.selectedKey, resolved(), 'selectedKey') },
      get defaultSelectedKey() { return pick(props.defaultSelectedKey, resolved(), 'defaultSelectedKey') },
      get disabledKeys() { return pick(props.disabledKeys, resolved(), 'disabledKeys') },
      get onSelectionChange() { return props.onSelectionChange },
      get id() { return pick(props.id, resolved(), 'id') },
      get 'aria-label'() { return aria('aria-label') },
      get 'aria-labelledby'() { return aria('aria-labelledby') },
      get 'aria-describedby'() { return aria('aria-describedby') },
      get 'aria-details'() { return aria('aria-details') },
      get className() { return pick(props.className as any, resolved(), 'className') },
      get style() { return pick(props.style as any, resolved(), 'style') },
      get ref() { return readContextRef(resolved()) },
    }

    provide(TabsContextKey, tabsContext)
    provide(TabListStateContextKey, state)

    const {focusWithinProps} = useFocusWithin({})
    const focusVisible = useFocusVisible()
    const isFocusWithin = ref(false)

    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    function syncExternal() {
      assignRef(externalRef(), rootEl.value)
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
      mountedEl = rootEl.value
      syncExternal()
      syncContextRef(rootEl.value)
    })
    onUpdated(() => {
      if (mountedEl !== rootEl.value) {
        if (mountedEl) assignRefIfCurrent(externalRef(), null, mountedEl)
        mountedEl = rootEl.value
      }
      syncExternal()
      syncContextRef(rootEl.value)
    })
    onUnmounted(() => {
      assignRefIfCurrent(externalRef(), null, mountedEl)
      releaseContextRef()
      mountedEl = null
    })

    return () => {
      const built = buildTabCollection(slots.default?.() ?? [])
      collectionNodes.value = built.nodes

      const values = {
        orientation: orientation(),
        isFocusWithin: isFocusWithin.value,
        isFocusVisible: focusVisible.isFocusVisible.value && isFocusWithin.value,
      }
      const className = mergeClassNames(
        resolved()?.className,
        localClassValue(props, attrs as any),
        values,
        'react-aria-Tabs',
      )
      const style = mergeRenderStyle(resolved()?.style, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })
      const dom = bindDom({
        ...domFrom({...attrs, ...resolved()}),
        ...focusWithinProps,
        onFocusin: (e: FocusEvent) => {
          isFocusWithin.value = true
          focusVisible.focusProps.onFocus(e)
          ;(focusWithinProps as any).onFocusin?.(e)
        },
        onFocusout: (e: FocusEvent) => {
          ;(focusWithinProps as any).onFocusout?.(e)
          // isFocusWithin updated by useFocusWithin
          if (!(e.currentTarget as Node)?.contains?.(e.relatedTarget as Node)) {
            isFocusWithin.value = false
            focusVisible.focusProps.onBlur(e)
          }
        },
        class: className ?? 'react-aria-Tabs',
        style,
        'data-orientation': orientation(),
        'data-focused': isFocusWithin.value || undefined,
        'data-focus-visible': (focusVisible.isFocusVisible.value && isFocusWithin.value) || undefined,
        'data-disabled': state.isDisabled || undefined,
        ref: (el: any) => { rootEl.value = el as HTMLElement },
      })

      return h('div', dom, built.rendered)
    }
  },
})

export const TabList = defineComponent({
  name: 'TabList',
  inheritAttrs: false,
  props: {
    items: {type: Array as PropType<unknown[] | undefined>, default: undefined},
    dependencies: {type: Array as PropType<unknown[] | undefined>, default: undefined},
    className: {type: null as unknown as PropType<TabListProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<TabListProps['style']>, default: undefined},
    'aria-label': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-labelledby': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-describedby': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-details': {type: String as PropType<string | null | undefined>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state = inject(TabListStateContextKey, null)
    const tabsCtx = inject(TabsContextKey, null)
    const rootEl = ref<HTMLElement | null>(null)
    const instance = getCurrentInstance()

    // Without a Tabs parent, degrade to Collection (children only, no navigation).
    if (!state) {
      return () => {
        if (props.items) {
          return h(Collection, {items: props.items, dependencies: props.dependencies}, slots)
        }
        return slots.default?.() ?? []
      }
    }

    const orientation = () =>
      (tabsCtx && (isRef(tabsCtx) ? (tabsCtx as any).value : tabsCtx)?.orientation) === 'vertical'
        ? 'vertical'
        : 'horizontal'
    const keyboardActivation = () =>
      (tabsCtx && (isRef(tabsCtx) ? (tabsCtx as any).value : tabsCtx)?.keyboardActivation) === 'manual'
        ? 'manual'
        : 'automatic'

    const aria = (name: 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-details') =>
      readAriaProp(props, attrs as Record<string, any>, null, name)

    const {tabListProps} = useTabList(
      {
        orientation,
        keyboardActivation,
        'aria-label': () => aria('aria-label'),
        'aria-labelledby': () => aria('aria-labelledby'),
        'aria-describedby': () => aria('aria-describedby'),
        'aria-details': () => aria('aria-details'),
      },
      state,
      rootEl,
    )

    // Dynamic Collection context for items prop.
    if (props.items) {
      provide(CollectionContextKey, {
        items: computed(() => props.items as unknown[]),
        dependencies: computed(() => props.dependencies ?? []),
      })
    }

    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }

    onMounted(() => assignRef(externalRef(), rootEl.value))
    onUpdated(() => assignRef(externalRef(), rootEl.value))
    onUnmounted(() => assignRef(externalRef(), null))

    return () => {
      const values = {orientation: orientation() as Orientation, state}
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        values,
        'react-aria-TabList',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })
      const bag = mergeProps(
        bindDom({
          ...domFrom(attrs as any),
          class: className ?? 'react-aria-TabList',
          style,
          'data-orientation': orientation(),
          ref: (el: any) => { rootEl.value = el as HTMLElement },
        }),
        tabListProps,
      )
      // User-supplied id on TabList is not the DOM id (collection / labeling uses generated ids).
      delete bag.id
      // Materialize orientation as a plain value so Vue's prop patch sees the change
      // when Tabs flips horizontal ↔ vertical (live getters on both VNodes look equal).
      bag['aria-orientation'] = orientation()
      const label = aria('aria-label')
      const labelledby = aria('aria-labelledby')
      const describedby = aria('aria-describedby')
      const details = aria('aria-details')
      if (label != null) bag['aria-label'] = label
      else delete bag['aria-label']
      if (labelledby != null) bag['aria-labelledby'] = labelledby
      else delete bag['aria-labelledby']
      if (describedby != null) bag['aria-describedby'] = describedby
      else delete bag['aria-describedby']
      if (details != null) bag['aria-details'] = details
      else delete bag['aria-details']

      const children = props.items
        ? h(Collection, {items: props.items, dependencies: props.dependencies}, slots)
        : slots.default?.()

      return h('div', bag, children)
    }
  },
})

export const Tab = defineComponent({
  name: 'Tab',
  inheritAttrs: false,
  props: {
    id: {type: null as unknown as PropType<Key | undefined>, default: undefined},
    isDisabled: {type: Boolean, default: undefined},
    textValue: {type: String, default: undefined},
    href: {type: String, default: undefined},
    target: {type: String, default: undefined},
    rel: {type: String, default: undefined},
    download: {type: [String, Boolean] as PropType<string | boolean | undefined>, default: undefined},
    shouldSelectOnPressUp: {type: Boolean, default: undefined},
    className: {type: null as unknown as PropType<TabProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<TabProps['style']>, default: undefined},
    'aria-label': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-labelledby': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-describedby': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-details': {type: String as PropType<string | null | undefined>, default: undefined},
  },
  emits: {
    press: (_e: any) => true,
    pressstart: (_e: any) => true,
    pressend: (_e: any) => true,
    pressup: (_e: any) => true,
    presschange: (_v: boolean) => true,
    hoverstart: (_e: any) => true,
    hoverend: (_e: any) => true,
    hoverchange: (_v: boolean) => true,
    focus: (_e: any) => true,
    blur: (_e: any) => true,
    focuschange: (_v: boolean) => true,
  },
  setup(props, {slots, attrs, emit}) {
    const state = inject(TabListStateContextKey, null)
    if (!state) {
      throw new Error('Tab must be used within a Tabs')
    }
    const itemRef = ref<HTMLElement | null>(null)
    const itemKey = computed(() => props.id as Key)
    const aria = (name: 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-details') =>
      readAriaProp(props, attrs as Record<string, any>, null, name)

    // Press callbacks must go through usePress options — VNode onPress* listeners
    // are not DOM events and never fire from pointer handlers alone.
    const pressForward = {
      onPress: (e: any) => {
        callDistinct([(attrs as any).onPress], e)
        emit('press', e)
      },
      onPressStart: (e: any) => {
        callDistinct([(attrs as any).onPressStart, (attrs as any).onPressstart], e)
        emit('pressstart', e)
      },
      onPressEnd: (e: any) => {
        callDistinct([(attrs as any).onPressEnd, (attrs as any).onPressend], e)
        emit('pressend', e)
      },
      onPressUp: (e: any) => {
        callDistinct([(attrs as any).onPressUp, (attrs as any).onPressup], e)
        emit('pressup', e)
      },
      onPressChange: (v: boolean) => {
        callDistinct([(attrs as any).onPressChange, (attrs as any).onPresschange], v)
        emit('presschange', v)
      },
    }

    const {
      tabProps,
      isSelected,
      isDisabled,
      isPressed,
      isFocused,
      isFocusVisible,
    } = useTab(
      {
        key: itemKey,
        isDisabled: () => props.isDisabled,
        shouldSelectOnPressUp: () => props.shouldSelectOnPressUp,
        'aria-label': () => aria('aria-label') as any,
        'aria-labelledby': () => aria('aria-labelledby') as any,
        'aria-describedby': () => aria('aria-describedby') as any,
        'aria-details': () => aria('aria-details') as any,
        ...pressForward,
      },
      state,
      itemRef,
    )

    const {hoverProps, isHovered} = useHover({
      isDisabled: () => isDisabled.value,
      onHoverStart: (e) => {
        callDistinct([(attrs as any).onHoverStart, (attrs as any).onHoverstart], e)
        emit('hoverstart', e)
      },
      onHoverEnd: (e) => {
        callDistinct([(attrs as any).onHoverEnd, (attrs as any).onHoverend], e)
        emit('hoverend', e)
      },
      onHoverChange: (v) => {
        callDistinct([(attrs as any).onHoverChange, (attrs as any).onHoverchange], v)
        emit('hoverchange', v)
      },
    })

    watchEffect(() => {
      if (isFocused.value && itemRef.value && document.activeElement !== itemRef.value) {
        itemRef.value.focus?.()
      }
    })

    const instance = getCurrentInstance()
    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    onMounted(() => assignRef(externalRef(), itemRef.value))
    onUpdated(() => assignRef(externalRef(), itemRef.value))
    onUnmounted(() => assignRef(externalRef(), null))

    return () => {
      const values: TabRenderProps = {
        isSelected: isSelected.value,
        isDisabled: isDisabled.value,
        isFocused: isFocused.value,
        isFocusVisible: isFocusVisible.value,
        isPressed: isPressed.value,
        isHovered: isHovered.value,
      }
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        values,
        'react-aria-Tab',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })

      const href = props.href ?? state.collection.value.getItem(itemKey.value)?.props?.href
      const ElementType = href ? 'a' : 'div'

      const domProps = domFrom(attrs as any)
      // User-supplied id is the collection key, not the DOM id. Strip it before
      // merging generated tabProps.id from useTab.
      delete domProps.id
      delete (domProps as any).onClick

      const bag = mergeProps(
        bindDom({
          ...domProps,
          class: className ?? 'react-aria-Tab',
          style,
          'data-selected': values.isSelected || undefined,
          'data-disabled': values.isDisabled || undefined,
          'data-focused': values.isFocused || undefined,
          'data-focus-visible': values.isFocusVisible || undefined,
          'data-pressed': values.isPressed || undefined,
          'data-hovered': values.isHovered || undefined,
          ref: (el: any) => { itemRef.value = el as HTMLElement },
        }),
        tabProps,
        hoverProps,
        {
          onFocus: (e: FocusEvent) => {
            callDistinct([(attrs as any).onFocus], e)
            emit('focus', e)
            emit('focuschange', true)
            tabProps.onFocus?.(e)
          },
          onBlur: (e: FocusEvent) => {
            callDistinct([(attrs as any).onBlur], e)
            emit('blur', e)
            emit('focuschange', false)
            tabProps.onBlur?.(e)
          },
        },
      )
      // Materialize selection/focus ARIA as plain values each render so Vue's
      // prop patch does not keep a stale getter snapshot for aria-selected /
      // tabIndex / aria-controls.
      bag['aria-selected'] = values.isSelected
      bag['aria-disabled'] = values.isDisabled || undefined
      bag['aria-controls'] = values.isSelected ? tabProps['aria-controls'] : undefined
      bag.tabIndex = tabProps.tabIndex
      bag.id = tabProps.id

      // Ensure link attributes from props when rendering <a>.
      if (href) {
        bag.href = href
        if (props.target != null) bag.target = props.target
        if (props.rel != null) bag.rel = props.rel
        if (props.download != null) bag.download = props.download
      }

      return h(ElementType, bag, slots.default?.())
    }
  },
})

export const TabPanels = defineComponent({
  name: 'TabPanels',
  inheritAttrs: false,
  props: {
    items: {type: Array as PropType<unknown[] | undefined>, default: undefined},
    dependencies: {type: Array as PropType<unknown[] | undefined>, default: undefined},
    className: {type: String, default: undefined},
    style: {type: null as unknown as PropType<string | Record<string, any> | undefined>, default: undefined},
    'aria-label': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-labelledby': {type: String as PropType<string | null | undefined>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const rootEl = ref<HTMLElement | null>(null)
    const instance = getCurrentInstance()

    if (props.items) {
      provide(CollectionContextKey, {
        items: computed(() => props.items as unknown[]),
        dependencies: computed(() => props.dependencies ?? []),
      })
    }

    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    onMounted(() => assignRef(externalRef(), rootEl.value))
    onUpdated(() => assignRef(externalRef(), rootEl.value))
    onUnmounted(() => assignRef(externalRef(), null))

    const aria = (name: 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-details') =>
      readAriaProp(props, attrs as Record<string, any>, null, name)

    return () => {
      const className = props.className ?? (attrs as any).className ?? (attrs as any).class
      const bag = bindDom({
        ...domFrom(attrs as any),
        class: className ?? 'react-aria-TabPanels',
        style: props.style ?? (attrs as any).style,
        'aria-label': aria('aria-label'),
        'aria-labelledby': aria('aria-labelledby'),
        ref: (el: any) => { rootEl.value = el as HTMLElement },
      })
      delete bag.id

      const children = props.items
        ? h(Collection, {items: props.items, dependencies: props.dependencies}, slots)
        : slots.default?.()

      return h('div', bag, children)
    }
  },
})

export const TabPanel = defineComponent({
  name: 'TabPanel',
  inheritAttrs: false,
  props: {
    id: {type: null as unknown as PropType<Key | undefined>, default: undefined},
    shouldForceMount: {type: Boolean, default: undefined},
    className: {type: null as unknown as PropType<TabPanelProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<TabPanelProps['style']>, default: undefined},
    'aria-label': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-labelledby': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-describedby': {type: String as PropType<string | null | undefined>, default: undefined},
    'aria-details': {type: String as PropType<string | null | undefined>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state = inject(TabListStateContextKey, null)
    if (!state) {
      throw new Error('TabPanel must be used within a Tabs')
    }
    const panelRef = ref<HTMLElement | null>(null)
    const instance = getCurrentInstance()

    const aria = (name: 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-details') =>
      readAriaProp(props, attrs as Record<string, any>, null, name)

    const {tabPanelProps} = useTabPanel(
      {
        id: () => props.id,
        'aria-label': () => aria('aria-label') as any,
        'aria-labelledby': () => aria('aria-labelledby') as any,
        'aria-describedby': () => aria('aria-describedby') as any,
        'aria-details': () => aria('aria-details') as any,
      },
      state,
      panelRef,
    )

    const focusVisible = useFocusVisible()
    const isFocused = ref(false)

    // Nested Tabs isolation: null both contexts inside the panel.
    provide(TabsContextKey, null)
    provide(TabListStateContextKey, null)

    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    onMounted(() => assignRef(externalRef(), panelRef.value))
    onUpdated(() => assignRef(externalRef(), panelRef.value))
    onUnmounted(() => assignRef(externalRef(), null))

    return () => {
      const isSelected = state.selectedKey === props.id
      if (!isSelected && !props.shouldForceMount) {
        return null
      }

      const values: TabPanelRenderProps = {
        isFocused: isFocused.value,
        isFocusVisible: isFocused.value && focusVisible.isFocusVisible.value,
        isInert: !isSelected,
        state,
      }
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        values,
        'react-aria-TabPanel',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })

      const base = bindDom({
        ...domFrom(attrs as any),
        class: className ?? 'react-aria-TabPanel',
        style,
        'data-focused': values.isFocused || undefined,
        'data-focus-visible': values.isFocusVisible || undefined,
        'data-inert': !isSelected ? 'true' : undefined,
        inert: !isSelected ? true : undefined,
        ref: (el: any) => { panelRef.value = el as HTMLElement },
        onFocus: (e: FocusEvent) => {
          if (e.target === panelRef.value) {
            isFocused.value = true
            focusVisible.focusProps.onFocus(e)
          }
        },
        onBlur: (e: FocusEvent) => {
          if (e.target === panelRef.value) {
            isFocused.value = false
            focusVisible.focusProps.onBlur(e)
          }
        },
      })
      delete base.id

      // Unselected force-mounted panels must not merge selected-state tabPanelProps / focus props.
      const bag = isSelected ? mergeProps(base, tabPanelProps) : base

      return h('div', bag, slots.default?.())
    }
  },
})
