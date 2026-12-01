/*
 * Port of `react-aria-components@1.22.1` `Breadcrumbs` / `Breadcrumb`
 * (`packages/react-aria-components/src/Breadcrumbs.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Collects `Breadcrumb` children by component name; the last
 * item is current. Composes the existing `Collection` for dynamic `items`.
 * Native href / LinkContext only — RouterProvider omitted. Does not change
 * Collection.ts / ListBox / TagGroup / GridList source.
 */

import {
  Fragment,
  cloneVNode,
  defineComponent,
  h,
  inject,
  isVNode,
  provide,
  type InjectionKey,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue'
import {mergeProps, useBreadcrumbs} from 'vue-aria'
import type {Key} from 'vue-stately/useListState'
import {Collection as CollectionComponent} from './Collection'
import {LinkContextKey} from './Link'
import {
  assignRef,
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

export interface BreadcrumbsProps<T = any> {
  items?: T[]
  dependencies?: unknown[]
  isDisabled?: boolean
  onAction?: (key: Key) => void
  id?: string
  slot?: string | null
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  className?: string | ((values: {defaultClassName?: string}) => string)
  style?: string | Record<string, any>
}

export interface BreadcrumbRenderProps {
  /**
   * Whether the breadcrumb is for the current page.
   * @selector [data-current]
   */
  isCurrent: boolean
  /**
   * Whether the breadcrumb is disabled.
   * @selector [data-disabled]
   */
  isDisabled: boolean
}

export interface BreadcrumbProps {
  /**
   * A unique id for the breadcrumb, which will be passed to `onAction` when the
   * breadcrumb is pressed.
   */
  id?: Key
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  className?: string | ((values: BreadcrumbRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: BreadcrumbRenderProps & {defaultStyle: Record<string, any>}) => any)
}

export const BreadcrumbsContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.BreadcrumbsContext',
)
export {BreadcrumbsContextKey as BreadcrumbsContext}

/** Per-item info provided when Breadcrumbs renders collected Breadcrumb children. */
const BreadcrumbItemInfoKey: InjectionKey<{
  isCurrent: boolean
  itemKey: Key
} | null> = Symbol.for('vue-aria-components.BreadcrumbItemInfo')

const boolAttr = (v: unknown): string | undefined =>
  v === true || v === 'true' || v === '' ? 'true' : undefined

function flatten(v: VNodeChild): VNode[] {
  if (v == null || typeof v === 'boolean') return []
  if (Array.isArray(v)) return v.flatMap(flatten)
  if (isVNode(v)) {
    if (v.type === Fragment) return flatten(v.children as any)
    return [v]
  }
  return []
}

function getComponentName(v: VNode): string | null {
  const t: any = v.type
  if (!t) return null
  if (typeof t === 'string') return null
  return t.name || t.__name || null
}

function genKey(prefix = 'item', ...segments: Array<string | number>): Key {
  const suffix = segments.join('-')
  return suffix ? `$$va-${prefix}-${suffix}` : `$$va-${prefix}`
}

interface CollectedBreadcrumb {
  key: Key
  vnode: VNode
}

function collectBreadcrumbs(
  vnodes: VNodeChild,
  path: Array<Key | number> = [],
): CollectedBreadcrumb[] {
  const out: CollectedBreadcrumb[] = []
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
      const childVNodes =
        items && Array.isArray(items) && items.length > 0
          ? items.flatMap((item: any) => flatten(children?.({item}) ?? []))
          : flatten(typeof children === 'function' ? (children() ?? []) : children)
      out.push(...collectBreadcrumbs(childVNodes, [...path, index]))
      index += 1
      continue
    }
    if (name === 'Breadcrumb') {
      const key = (props.id ?? null) as Key | null
      const resolvedKey = key ?? genKey('item', ...path, index)
      const itemVNode = key != null ? vnode : cloneVNode(vnode, {id: resolvedKey})
      out.push({key: resolvedKey, vnode: itemVNode})
      index += 1
    }
  }
  return out
}

const BreadcrumbItemProvider = defineComponent({
  name: 'BreadcrumbItemProvider',
  props: {
    isCurrent: {type: Boolean, required: true},
    itemKey: {type: null as unknown as PropType<Key>, required: true},
    breadcrumbsCtx: {type: Object as PropType<Record<string, any>>, required: true},
  },
  setup(props, {slots}) {
    provide(BreadcrumbItemInfoKey, {
      get isCurrent() {
        return props.isCurrent
      },
      get itemKey() {
        return props.itemKey
      },
    })
    // Re-provide the breadcrumbs props context so Breadcrumb sees isDisabled / onAction
    // (same pattern as official BreadcrumbsContext.Provider value={props}).
    provide(BreadcrumbsContextKey, props.breadcrumbsCtx)
    return () => slots.default?.()
  },
})

/**
 * Breadcrumbs display a hierarchy of links to the current page or resource in an application.
 */
export const Breadcrumbs = defineComponent({
  name: 'Breadcrumbs',
  inheritAttrs: false,
  props: {
    items: {type: Array as PropType<any[] | undefined>, default: undefined},
    dependencies: {type: Array as PropType<unknown[] | undefined>, default: undefined},
    isDisabled: {type: Boolean, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: [String, null] as PropType<string | null | undefined>, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
    onAction: {type: Function as PropType<((key: Key) => void) | undefined>, default: undefined},
  },
  emits: {
    action: (_key: Key) => true,
  },
  setup(props, {slots, emit, attrs}) {
    const ctxSource = inject(BreadcrumbsContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const {navProps} = useBreadcrumbs({
      id: () => pickLocal('id'),
      'aria-label': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-label') as any,
      'aria-labelledby': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby') as any,
      'aria-describedby': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-describedby') as any,
      'aria-details': () =>
        readAriaProp(props as any, attrs as any, resolved(), 'aria-details') as any,
    })

    return () => {
      const ctx = resolved()
      const isDisabled = Boolean(pickLocal<boolean | undefined>('isDisabled'))
      const onAction = (key: Key) => {
        const action =
          props.onAction ??
          pickLocal<((k: Key) => void) | undefined>('onAction') ??
          ctx?.onAction
        action?.(key)
        emit('action', key)
      }

      const breadcrumbsCtx: Record<string, any> = {
        get isDisabled() {
          return isDisabled
        },
        onAction,
      }

      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        {defaultClassName: 'react-aria-Breadcrumbs'},
        'react-aria-Breadcrumbs',
      )
      const style = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        {defaultStyle: {}} as unknown as Record<string, unknown>,
      )

      // Compose Collection for dynamic items (same expansion rules as Collection.ts).
      const rawChildren = Array.isArray(props.items)
        ? h(
            CollectionComponent,
            {items: props.items, dependencies: props.dependencies},
            {default: (slotProps: any) => slots.default?.(slotProps) ?? []},
          )
        : (slots.default?.() ?? [])

      const collected = collectBreadcrumbs(rawChildren)
      const lastIndex = collected.length - 1

      const ctxRef = readContextRef(ctx)
      const children = collected.map((item, index) =>
        h(
          BreadcrumbItemProvider,
          {
            key: item.key,
            isCurrent: index === lastIndex,
            itemKey: item.key,
            breadcrumbsCtx,
          },
          () => item.vnode,
        ),
      )

      return h(
        'ol',
        bindDom(
          mergeProps(
            domFrom(ctx),
            domFrom(attrs as Record<string, any>),
            navProps,
            {
              ref: (el: any) => {
                assignRef(ctxRef, el)
                assignRef((attrs as any).ref, el)
              },
              slot: props.slot || undefined,
              class: className ?? 'react-aria-Breadcrumbs',
              style,
            },
          ),
        ),
        children,
      )
    }
  },
})

/**
 * A Breadcrumb represents an individual item in a `<Breadcrumbs>` list.
 */
export const Breadcrumb = defineComponent({
  name: 'Breadcrumb',
  inheritAttrs: false,
  props: {
    id: {type: null as unknown as PropType<Key | undefined>, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const breadcrumbsCtx = inject(BreadcrumbsContextKey, null)
    const itemInfo = inject(BreadcrumbItemInfoKey, null)

    // Live LinkContext for composed Link children (official LinkContext.Provider).
    const linkProps: Record<string, any> = {
      get 'aria-current'() {
        return itemInfo?.isCurrent ? ('page' as const) : undefined
      },
      get isDisabled() {
        return Boolean(breadcrumbsCtx?.isDisabled) || Boolean(itemInfo?.isCurrent)
      },
      onPress: () => {
        if (itemInfo?.isCurrent) return
        const key = itemInfo?.itemKey ?? props.id
        if (key != null) breadcrumbsCtx?.onAction?.(key)
      },
    }
    provide(LinkContextKey, linkProps)

    return () => {
      const isCurrent = Boolean(itemInfo?.isCurrent)
      const isDisabled = Boolean(breadcrumbsCtx?.isDisabled) || isCurrent

      const values: BreadcrumbRenderProps = {
        isCurrent,
        isDisabled,
      }

      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-Breadcrumb',
      )
      const style = mergeRenderStyle(
        undefined,
        props.style ?? (attrs as any).style,
        {...values, defaultStyle: {}} as unknown as Record<string, unknown>,
      )

      const attrsDom = domFrom(attrs as Record<string, any>)
      delete attrsDom.id

      return h(
        'li',
        bindDom(
          mergeProps(attrsDom, {
            class: className ?? 'react-aria-Breadcrumb',
            style,
            'aria-label':
              readAriaProp(props as any, attrs as any, null, 'aria-label') ?? undefined,
            'aria-labelledby':
              readAriaProp(props as any, attrs as any, null, 'aria-labelledby') ?? undefined,
            'aria-describedby':
              readAriaProp(props as any, attrs as any, null, 'aria-describedby') ?? undefined,
            'aria-details':
              readAriaProp(props as any, attrs as any, null, 'aria-details') ?? undefined,
            'data-disabled': boolAttr(isDisabled),
            'data-current': boolAttr(isCurrent),
          }),
        ),
        slots.default?.(values),
      )
    }
  },
})
