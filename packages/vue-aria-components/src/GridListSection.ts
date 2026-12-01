/*
 * Port of `GridListSection` / `GridListHeader` from
 * `packages/react-aria-components/src/GridList.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 */

import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onMounted,
  onUnmounted,
  onUpdated,
  provide,
  ref,
  type PropType,
} from 'vue'
import {mergeProps} from 'vue-aria'
import {useGridListSection} from 'vue-aria/useGridList'
import type {Key} from 'vue-stately/useListState'
import {ListStateContextKey} from './context'
import {
  GridListHeaderContextKey,
  GridListHeaderInnerContextKey,
} from './gridListContext'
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

export interface GridListSectionProps {
  id?: Key
  value?: unknown
  'aria-label'?: string
  className?: string | ((values: {defaultClassName?: string}) => string)
  style?: string | Record<string, any> | ((values: {defaultStyle: Record<string, any>}) => any)
}

export interface GridListHeaderProps {
  className?: string | ((values: {defaultClassName?: string}) => string)
  style?: string | Record<string, any> | ((values: {defaultStyle: Record<string, any>}) => any)
  id?: string
  slot?: string | null
}

export const GridListSection = defineComponent({
  name: 'GridListSection',
  inheritAttrs: false,
  props: {
    id: {type: null as unknown as any, default: undefined},
    value: {type: null, default: undefined},
    'aria-label': {type: String, default: undefined},
    className: {type: null as unknown as PropType<GridListSectionProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<GridListSectionProps['style']>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state = inject(ListStateContextKey, null)
    if (!state) {
      throw new Error('GridListSection must be used within a GridList')
    }
    const sectionRef = ref<HTMLElement | null>(null)
    const headingRef = ref<HTMLElement | null>(null)
    const ariaLabel =
      props['aria-label'] ??
      (attrs as any)['aria-label'] ??
      (props as any).ariaLabel ??
      (attrs as any).ariaLabel

    const {rowHeaderProps, rowProps, rowGroupProps} = useGridListSection(
      {'aria-label': ariaLabel},
      state as any,
      sectionRef as any,
    )

    provide(GridListHeaderContextKey, {
      ...rowProps,
      get ref() {
        return headingRef
      },
    })
    provide(GridListHeaderInnerContextKey, rowHeaderProps)

    const instance = getCurrentInstance()
    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    onMounted(() => assignRef(externalRef(), sectionRef.value))
    onUpdated(() => assignRef(externalRef(), sectionRef.value))
    onUnmounted(() => assignRef(externalRef(), null))

    return () => {
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        {defaultClassName: 'react-aria-GridListSection'},
        'react-aria-GridListSection',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        defaultStyle: {},
      })
      return h(
        'div',
        mergeProps(domFrom(attrs as any), bindDom(rowGroupProps), {
          ref: (el: any) => {
            sectionRef.value = el as HTMLElement
          },
          class: className ?? 'react-aria-GridListSection',
          style,
        }),
        slots.default?.(),
      )
    }
  },
})

export const GridListHeader = defineComponent({
  name: 'GridListHeader',
  inheritAttrs: false,
  props: {
    className: {type: null as unknown as PropType<GridListHeaderProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<GridListHeaderProps['style']>, default: undefined},
    id: {type: String, default: undefined},
    slot: {type: String as PropType<string | null | undefined>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const injected = inject(GridListHeaderContextKey, null)
    const rowHeaderProps = inject(GridListHeaderInnerContextKey, null)
    const headerRef = ref<HTMLElement | null>(null)

    const slotValue = () => {
      if (props.slot !== undefined) return props.slot
      return (attrs.slot as string | null | undefined)
    }
    const resolved = () => readSlotContext(injected as any, slotValue())

    const instance = getCurrentInstance()
    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    onMounted(() => {
      assignRef(externalRef(), headerRef.value)
      const ctxRef = readContextRef(resolved())
      assignRef(ctxRef, headerRef.value)
    })
    onUpdated(() => {
      assignRef(externalRef(), headerRef.value)
      const ctxRef = readContextRef(resolved())
      assignRef(ctxRef, headerRef.value)
    })
    onUnmounted(() => {
      assignRef(externalRef(), null)
      const ctxRef = readContextRef(resolved())
      assignRef(ctxRef, null)
    })

    return () => {
      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as any),
        {defaultClassName: 'react-aria-GridListHeader'},
        'react-aria-GridListHeader',
      )
      const style = mergeRenderStyle(ctx?.style, props.style ?? (attrs as any).style, {
        defaultStyle: {},
      })
      const bag = mergeProps(
        domFrom(ctx),
        domFrom(attrs as any),
        {
          ref: (el: any) => {
            headerRef.value = el as HTMLElement
          },
          role: (ctx as any)?.role ?? 'row',
          class: className ?? 'react-aria-GridListHeader',
          style,
          id: pick(props.id, ctx, 'id'),
        },
      )
      return h('div', bag, [
        h('div', {...(rowHeaderProps ?? {}), style: {display: 'contents'}}, slots.default?.()),
      ])
    }
  },
})
