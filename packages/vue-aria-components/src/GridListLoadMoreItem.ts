/*
 * Port of `GridListLoadMoreItem` from
 * `packages/react-aria-components/src/GridList.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 *
 * Implements the official IntersectionObserver sentinel via a private
 * `useLoadMoreSentinel` port — no Virtualizer / async-list infrastructure.
 */

import {
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
  type PropType,
} from 'vue'
import {ListStateContextKey} from './context'
import {assignRef, localClassValue, mergeClassNames, mergeRenderStyle} from './toolbarDom'

export interface GridListLoadMoreItemProps {
  /**
   * @default 'react-aria-GridListLoadingIndicator'
   */
  className?: string
  style?: string | Record<string, any>
  children?: unknown
  /** Whether or not the loading spinner should be rendered. */
  isLoading?: boolean
  /** Called when the sentinel intersects the scroll parent. */
  onLoadMore?: () => void
  /**
   * Offset from the bottom of the scrollable region that should trigger load more,
   * as a percentage of the scroll body's client height.
   * @default 1
   */
  scrollOffset?: number
}

function getScrollParent(node: Element | null): Element | null {
  if (!node || typeof getComputedStyle !== 'function') return null
  let parent: Element | null = node.parentElement
  while (parent) {
    const style = getComputedStyle(parent)
    const overflowY = style.overflowY
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return parent
    }
    parent = parent.parentElement
  }
  return (typeof document !== 'undefined' ? document.documentElement : null)
}

/**
 * Private port of official `useLoadMoreSentinel` — IntersectionObserver only.
 */
function useLoadMoreSentinel(options: {
  onLoadMore?: () => void
  scrollOffset?: number
  collectionSize: () => number
}, sentinelRef: {value: HTMLElement | null}) {
  let observer: IntersectionObserver | null = null

  const setup = () => {
    if (observer) {
      observer.disconnect()
      observer = null
    }
    const el = sentinelRef.value
    if (!el || typeof IntersectionObserver === 'undefined') return
    const margin = 100 * (options.scrollOffset ?? 1)
    const rootMargin = `0px ${margin}% ${margin}% ${margin}%`
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && options.onLoadMore) {
            options.onLoadMore()
          }
        }
      },
      {
        root: getScrollParent(el) as HTMLElement | null,
        rootMargin,
      },
    )
    observer.observe(el)
  }

  onMounted(setup)
  watch(() => options.collectionSize(), setup)
  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })
}

export const GridListLoadMoreItem = defineComponent({
  name: 'GridListLoadMoreItem',
  inheritAttrs: false,
  props: {
    className: {type: String, default: undefined},
    style: {type: null as unknown as PropType<GridListLoadMoreItemProps['style']>, default: undefined},
    isLoading: {type: Boolean, default: undefined},
    onLoadMore: {type: Function as PropType<(() => void) | undefined>, default: undefined},
    scrollOffset: {type: Number, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state = inject(ListStateContextKey, null)
    const sentinelRef = ref<HTMLElement | null>(null)
    const rootRef = ref<HTMLElement | null>(null)

    useLoadMoreSentinel(
      {
        onLoadMore: () => props.onLoadMore?.(),
        scrollOffset: props.scrollOffset,
        collectionSize: () => state?.collection.value.size ?? 0,
      },
      sentinelRef,
    )

    const instance = getCurrentInstance()
    function externalRef() {
      const raw = instance?.vnode.ref as {r?: unknown} | null | undefined
      return raw && typeof raw === 'object' && 'r' in raw ? raw.r : (attrs as any).ref
    }
    onMounted(() => assignRef(externalRef(), rootRef.value))
    onUpdated(() => assignRef(externalRef(), rootRef.value))
    onBeforeUnmount(() => assignRef(externalRef(), null))

    return () => {
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        {defaultClassName: 'react-aria-GridListLoadingIndicator'},
        'react-aria-GridListLoadingIndicator',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        defaultStyle: {},
      })
      const children = []
      children.push(
        h('div', {style: {position: 'relative', width: 0, height: 0}, inert: ''}, [
          h('div', {
            'data-testid': 'loadMoreSentinel',
            ref: (el: any) => {
              sentinelRef.value = el as HTMLElement
            },
            style: {position: 'absolute', height: 1, width: 1},
          }),
        ]),
      )
      if (props.isLoading && (slots.default || true)) {
        const body = slots.default?.()
        if (body) {
          children.push(
            h(
              'div',
              {
                ref: (el: any) => {
                  rootRef.value = el as HTMLElement
                },
                role: 'row',
                class: className ?? 'react-aria-GridListLoadingIndicator',
                style,
              },
              [h('div', {role: 'gridcell'}, body)],
            ),
          )
        }
      }
      return children
    }
  },
})
