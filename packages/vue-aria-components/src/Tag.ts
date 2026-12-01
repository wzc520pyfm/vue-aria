/*
 * Port of `Tag` from `packages/react-aria-components/src/TagGroup.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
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
import {useTag} from 'vue-aria/useTagGroup'
import type {Key} from 'vue-stately/useListState'
import {ButtonContextKey, ListStateContextKey} from './context'
import {DEFAULT_SLOT} from './defaultSlot'
import {
  assignRef,
  bindDom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  readAriaProp,
} from './toolbarDom'

export interface TagRenderProps {
  isDisabled: boolean
  isSelected: boolean
  isFocused: boolean
  isFocusVisible: boolean
  isPressed: boolean
  isHovered: boolean
  allowsRemoving: boolean
  allowsSelection?: boolean
  hasAction?: boolean
  selectionMode: 'none' | 'single' | 'multiple'
  selectionBehavior: 'toggle' | 'replace'
  id?: Key
}

export interface TagProps {
  id?: Key
  textValue?: string
  isDisabled?: boolean
  value?: unknown
  href?: string
  target?: string
  rel?: string
  download?: string | boolean
  onAction?: () => void
  className?: string | ((values: TagRenderProps & {defaultClassName?: string}) => string)
  style?:
    | string
    | Record<string, any>
    | ((values: TagRenderProps & {defaultStyle: Record<string, any>}) => any)
  'aria-label'?: string
}

export const Tag = defineComponent({
  name: 'Tag',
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
    className: {type: null as unknown as PropType<TagProps['className']>, default: undefined},
    style: {type: null as unknown as PropType<TagProps['style']>, default: undefined},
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
      throw new Error('Tag must be used within a TagGroup')
    }
    const itemRef = ref<HTMLElement | null>(null)
    const itemKey = computed<Key>(() => (props.id ?? null) as Key)
    const node = computed(() => {
      const existing = state.collection.value.getItem(itemKey.value)
      if (existing) {
        // Keep live item props (href / onAction / isDisabled) in sync with the component.
        return {
          ...existing,
          props: {
            ...(existing.props || {}),
            isDisabled: props.isDisabled,
            href: props.href ?? existing.props?.href,
            target: props.target ?? existing.props?.target,
            rel: props.rel ?? existing.props?.rel,
            download: props.download ?? existing.props?.download,
            onAction: props.onAction
              ? () => {
                  props.onAction?.()
                  emit('action')
                }
              : existing.props?.onAction,
            textValue: props.textValue ?? existing.textValue,
          },
          textValue: props.textValue ?? existing.textValue,
        }
      }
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
          onAction: props.onAction
            ? () => {
                props.onAction?.()
                emit('action')
              }
            : undefined,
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

    watchEffect(() => {
      // Match official non-production warning when textValue is missing for non-plain children.
      if (!node.value.textValue) {
        const children = slots.default?.({} as any)
        const isPlain =
          typeof children === 'string' ||
          (Array.isArray(children) &&
            children.every((c) => typeof c === 'string' || typeof c === 'number'))
        if (!isPlain && !props.textValue) {
          console.warn(
            'A `textValue` prop is required for <Tag> elements with non-plain text children for accessibility.',
          )
        }
      }
    })

    const {
      rowProps,
      gridCellProps,
      removeButtonProps,
      isFocused,
      isFocusVisible,
      isSelected,
      isDisabled,
      isPressed,
      isHovered: itemHovered,
      allowsSelection,
      hasAction,
      allowsRemoving,
    } = useTag({item: () => node.value as any}, state as any, itemRef as any)

    const interactive = computed(
      () => !!toBool(allowsSelection) || !!toBool(hasAction),
    )

    const {hoverProps, isHovered} = useHover({
      isDisabled: () => !interactive.value,
      onHoverStart: (e) => emit('hoverstart', e),
      onHoverEnd: (e) => emit('hoverend', e),
      onHoverChange: (v) => emit('hoverchange', v),
    })

    const {selectedAttrs} = useSelectable({isSelected: () => !!toBool(isSelected)})

    provide(ListStateContextKey, null)
    provide(
      ButtonContextKey,
      markRaw({
        slots: markRaw({
          [DEFAULT_SLOT]: {},
          remove: removeButtonProps,
        }),
      }),
    )

    watchEffect(() => {
      if (toBool(isFocused) && itemRef.value && document.activeElement !== itemRef.value) {
        if (!itemRef.value.contains(document.activeElement)) {
          itemRef.value.focus?.()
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
      const values: TagRenderProps = {
        isDisabled: toBool(isDisabled),
        isSelected: toBool(isSelected),
        isFocused: toBool(isFocused),
        isFocusVisible: toBool(isFocusVisible),
        isPressed: toBool(isPressed),
        isHovered: isHovered.value || toBool(itemHovered),
        allowsRemoving: !!allowsRemoving,
        allowsSelection: toBool(allowsSelection),
        hasAction: toBool(hasAction),
        selectionMode: state.selectionManager.selectionMode,
        selectionBehavior: state.selectionManager.selectionBehavior,
        id: itemKey.value,
      }
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as any),
        values,
        'react-aria-Tag',
      )
      const style = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle: {},
      })

      const dataAttrs: Record<string, any> = {
        ...toHeroDataAttrs({
          hovered: values.isHovered,
          focused: values.isFocused,
          focusVisible: values.isFocusVisible,
          disabled: values.isDisabled,
          pressed: values.isPressed,
        }),
        ...selectedAttrs.value,
      }
      if (values.allowsRemoving) dataAttrs['data-allows-removing'] = 'true'
      if (state.selectionManager.selectionMode !== 'none') {
        dataAttrs['data-selection-mode'] = state.selectionManager.selectionMode
      }

      // Materialize live row props for Vue patching.
      const bag = mergeProps(
        // Fresh attrs bag each render (undeclared DOM props like data-*).
        {...(attrs as Record<string, any>)},
        bindDom(rowProps),
        hoverProps,
        {
          ref: (el: any) => {
            itemRef.value = el as HTMLElement
          },
          class: className ?? 'react-aria-Tag',
          style,
          ...dataAttrs,
          'aria-label':
            readAriaProp(props, attrs as any, null, 'aria-label') ?? rowProps['aria-label'],
        },
      )

      for (const key of [
        'id',
        'tabIndex',
        'aria-selected',
        'aria-disabled',
        'aria-labelledby',
        'aria-describedby',
        'data-href',
        'data-target',
        'data-rel',
        'data-download',
      ]) {
        const v = rowProps[key]
        if (v == null) delete bag[key]
        else bag[key] = v
      }
      delete bag.href

      const childContent = slots.default?.(values)
      return h('div', bag, [
        h('div', {...gridCellProps, style: {display: 'contents'}}, childContent),
      ])
    }
  },
})

function toBool(v: any): boolean {
  if (v && typeof v === 'object' && 'value' in v) return !!v.value
  return !!v
}
