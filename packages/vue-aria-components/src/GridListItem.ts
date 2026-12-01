/*
 * Port of `GridListItem` from `packages/react-aria-components/src/GridList.tsx`
 * at adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 */

import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  markRaw,
  onMounted,
  onUnmounted,
  onUpdated,
  provide,
  ref,
  watchEffect,
  type PropType,
} from 'vue'
import {mergeProps, toHeroDataAttrs, useHover, useSelectable} from 'vue-aria'
import {useGridListItem, useGridListSelectionCheckbox} from 'vue-aria/useGridList'
import type {Key} from 'vue-stately/useListState'
import {
  ButtonContextKey,
  ListStateContextKey,
  TextContextKey,
} from './context'
import {
  CheckboxContextKey,
  CheckboxFieldContextKey,
} from './Checkbox'
import {DEFAULT_SLOT} from './defaultSlot'
import {
  assignRef,
  bindDom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  readAriaProp,
} from './toolbarDom'

export interface GridListItemRenderProps {
  isDisabled: boolean
  isSelected: boolean
  isFocused: boolean
  isFocusVisible: boolean
  isFocusVisibleWithin: boolean
  isPressed: boolean
  isHovered: boolean
  allowsDragging?: boolean
  isDragging?: boolean
  isDropTarget?: boolean
  selectionMode: 'none' | 'single' | 'multiple'
  selectionBehavior: 'toggle' | 'replace'
  id?: Key
  state: any
  hasAction?: boolean
  allowsSelection?: boolean
}

export interface GridListItemProps {
  id?: Key
  textValue?: string
  isDisabled?: boolean
  value?: unknown
  href?: string
  target?: string
  rel?: string
  download?: string | boolean
  onAction?: () => void
  focusMode?: 'child' | 'row'
  allowsArrowNavigation?: boolean
  shouldSelectOnPressUp?: boolean
  className?: string | ((values: GridListItemRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: GridListItemRenderProps & {defaultStyle: Record<string, any>}) => any)
  'aria-label'?: string
}

export const GridListItem = defineComponent({
  name: 'GridListItem',
  inheritAttrs: false,
  props: {
    id: {type: null as unknown as PropType<Key | undefined>, default: undefined},
    textValue: {type: String, default: undefined},
    isDisabled: {type: Boolean, default: false},
    value: {type: null, default: undefined},
    href: {type: String, default: undefined},
    target: {type: String, default: undefined},
    rel: {type: String, default: undefined},
    download: {type: [String, Boolean] as PropType<string | boolean | undefined>, default: undefined},
    onAction: {type: Function as PropType<(() => void) | undefined>, default: undefined},
    focusMode: {type: String as PropType<'child' | 'row' | undefined>, default: undefined},
    allowsArrowNavigation: {type: Boolean, default: undefined},
    shouldSelectOnPressUp: {type: Boolean, default: undefined},
    className: {type: null as unknown as PropType<GridListItemProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<GridListItemProps['style']>, default: undefined},
    'aria-label': {type: String, default: undefined},
  },
  emits: [
    'press',
    'pressstart',
    'pressend',
    'pressup',
    'presschange',
    'hoverstart',
    'hoverend',
    'hoverchange',
    'focus',
    'blur',
    'focuschange',
    'action',
  ],
  setup(props, {slots, attrs, emit}) {
    const state = inject(ListStateContextKey, null)
    if (!state) {
      throw new Error('GridListItem must be used within a GridList')
    }
    const itemRef = ref<HTMLElement | null>(null)
    const itemKey = computed<Key>(() => (props.id ?? null) as Key)
    const node = computed(() => {
      const existing = state.collection.value.getItem(itemKey.value)
      if (existing) return existing
      // Fallback node when collection walk has not yet injected the item.
      return {
        key: itemKey.value,
        type: 'item' as const,
        value: props.value,
        props: {
          isDisabled: props.isDisabled,
          href: props.href,
          target: props.target,
          rel: props.rel,
          download: props.download,
          onAction: props.onAction,
          textValue: props.textValue,
        },
        textValue: props.textValue,
        'aria-label': props['aria-label'],
        index: 0,
        level: 0,
        hasChildNodes: false,
        parentKey: null,
      }
    })

    const {
      rowProps,
      gridCellProps,
      descriptionProps,
      isFocused,
      isFocusVisible,
      isSelected,
      isDisabled,
      isPressed,
      isHovered: itemHovered,
      allowsSelection,
      hasAction,
    } = useGridListItem(
      {
        node: () => node.value as any,
        focusMode: props.focusMode,
        allowsArrowNavigation: props.allowsArrowNavigation,
        shouldSelectOnPressUp: props.shouldSelectOnPressUp,
        isDisabled: () => props.isDisabled,
        'aria-label': () =>
          readAriaProp(props, attrs as any, null, 'aria-label') as string | undefined,
        onAction: props.onAction
          ? () => {
              props.onAction?.()
              emit('action')
            }
          : undefined,
      },
      state as any,
      itemRef as any,
    )

    const {checkboxProps} = useGridListSelectionCheckbox({key: () => itemKey.value}, state as any)

    const {hoverProps, isHovered} = useHover({
      isDisabled: () => !allowsSelection.value && !hasAction.value,
      onHoverStart: (e) => {
        emit('hoverstart', e)
      },
      onHoverEnd: (e) => {
        emit('hoverend', e)
      },
      onHoverChange: (v) => {
        emit('hoverchange', v)
      },
    })

    const {selectedAttrs} = useSelectable({isSelected: () => isSelected.value})

    // Official nulls ListStateContext / SelectableCollectionContext inside the item
    // so nested collections do not inherit this list's state.
    provide(ListStateContextKey, null)
    // markRaw: keep live getters on checkboxProps from being wrapped by reactive().
    const checkboxContext = markRaw({
      slots: markRaw({
        [DEFAULT_SLOT]: {},
        selection: checkboxProps,
      }),
    })
    provide(CheckboxContextKey, checkboxContext)
    provide(CheckboxFieldContextKey, checkboxContext)
    provide(ButtonContextKey, {
      slots: {
        [DEFAULT_SLOT]:
          state.selectionManager.disabledBehavior === 'all' && isDisabled.value
            ? {isDisabled: true}
            : {},
      },
    })
    provide(TextContextKey, {
      slots: {
        [DEFAULT_SLOT]: {},
        description: descriptionProps,
      },
    })

    watchEffect(() => {
      if (isFocused.value && itemRef.value && document.activeElement !== itemRef.value) {
        // Only move DOM focus onto the row itself when focus is meant for the row
        // (not when a child already holds focus).
        if (!itemRef.value.contains(document.activeElement)) {
          itemRef.value.focus?.()
        } else if (document.activeElement === itemRef.value.parentElement) {
          itemRef.value.focus?.()
        } else if (isFocused.value && document.activeElement !== itemRef.value) {
          const active = document.activeElement
          if (!active || !itemRef.value.contains(active)) {
            itemRef.value.focus?.()
          }
        }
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
      // Refresh checkbox key each render
      const values: GridListItemRenderProps = {
        isDisabled: isDisabled.value,
        isSelected: isSelected.value,
        isFocused: isFocused.value,
        isFocusVisible: isFocusVisible.value,
        isFocusVisibleWithin: isFocusVisible.value,
        isPressed: isPressed.value,
        isHovered: isHovered.value || itemHovered.value,
        selectionMode: state.selectionManager.selectionMode,
        selectionBehavior: state.selectionManager.selectionBehavior,
        id: itemKey.value,
        state,
        hasAction: hasAction.value,
        allowsSelection: allowsSelection.value,
      }
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        values,
        'react-aria-GridListItem',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })

      const href = props.href ?? node.value?.props?.href
      const ElementType = href ? 'a' : 'div'
      const dataAttrs = {
        ...toHeroDataAttrs({
          hovered: values.isHovered,
          focused: values.isFocused,
          focusVisible: values.isFocusVisible,
          disabled: values.isDisabled,
          pressed: values.isPressed,
        }),
        ...selectedAttrs.value,
        ...(values.isFocusVisible
          ? {'data-focus-visible-within': 'true'}
          : {}),
      }
      if (state.selectionManager.selectionMode !== 'none') {
        ;(dataAttrs as any)['data-selection-mode'] = state.selectionManager.selectionMode
      }

      const bag = mergeProps(
        bindDom(rowProps),
        hoverProps,
        {
          ref: (el: any) => {
            itemRef.value = el as HTMLElement
          },
          class: className ?? 'react-aria-GridListItem',
          style,
          ...dataAttrs,
        },
      )

      if (href) {
        bag.href = href
        const target = props.target ?? node.value?.props?.target
        const rel = props.rel ?? node.value?.props?.rel
        const download = props.download ?? node.value?.props?.download
        if (target) bag.target = target
        if (rel) bag.rel = rel
        if (download != null) bag.download = download
      }

      // Materialize boolean ARIA so Vue patches correctly.
      if (rowProps['aria-selected'] != null) bag['aria-selected'] = String(rowProps['aria-selected'])
      else delete bag['aria-selected']
      if (rowProps['aria-disabled']) bag['aria-disabled'] = 'true'
      else delete bag['aria-disabled']

      return h(ElementType, bag, [
        h('div', {...gridCellProps, style: {display: 'contents'}}, slots.default?.(values)),
      ])
    }
  },
})
