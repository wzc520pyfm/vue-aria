/*
 * Port of `react-aria-components@1.22.1` `ColorThumb`
 * (`packages/react-aria-components/src/ColorThumb.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Consumes InternalColorThumbContext from ColorArea /
 * ColorSlider / ColorWheel. Contexts use Symbol.for so subpath bundles share
 * one identity.
 */

import {
  defineComponent,
  h,
  inject,
  type InjectionKey,
  type PropType,
  type Ref,
} from 'vue'
import {mergeProps, useFocusVisible, useHover} from 'vue-aria'
import type {Color} from 'vue-stately/Color'
import {filterDOMProps} from '../../vue-aria/src/utils/filterDOMProps'
import {
  bindDom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
} from './toolbarDom'

interface ColorState {
  getDisplayColor(): Color
  isDragging: boolean
}

export interface InternalColorThumbContextValue {
  state: ColorState
  thumbProps: Record<string, any>
  inputXRef: Ref<HTMLInputElement | null>
  inputYRef?: Ref<HTMLInputElement | null>
  xInputProps: Record<string, any>
  yInputProps?: Record<string, any>
  isDisabled?: boolean
}

export const InternalColorThumbContextKey: InjectionKey<InternalColorThumbContextValue | null> =
  Symbol.for('vue-aria-components.InternalColorThumbContext')
export {InternalColorThumbContextKey as InternalColorThumbContext}

export interface ColorThumbRenderProps {
  /** The selected color, excluding the alpha channel. */
  color: Color
  /** Whether this thumb is currently being dragged. @selector [data-dragging] */
  isDragging: boolean
  /** Whether the thumb is currently hovered with a mouse. @selector [data-hovered] */
  isHovered: boolean
  /** Whether the thumb is currently focused. @selector [data-focused] */
  isFocused: boolean
  /** Whether the thumb is keyboard focused. @selector [data-focus-visible] */
  isFocusVisible: boolean
  /** Whether the thumb is disabled. @selector [data-disabled] */
  isDisabled: boolean
}

export interface ColorThumbProps {
  className?: string | ((values: ColorThumbRenderProps) => string)
  style?: any
  onHoverStart?: (event: any) => void
  onHoverEnd?: (event: any) => void
  onHoverChange?: (isHovered: boolean) => void
  onHoverstart?: (event: any) => void
  onHoverend?: (event: any) => void
  onHoverchange?: (isHovered: boolean) => void
}

function boolAttr(value: boolean) {
  return value ? 'true' : undefined
}

function assignRef(target: unknown, el: unknown) {
  if (typeof target === 'function') {
    target(el)
    return
  }
  if (target && typeof target === 'object' && 'value' in (target as any)) {
    ;(target as {value: unknown}).value = el
  }
}

function layerStyle(position: Record<string, unknown>, extra: unknown) {
  if (extra == null || extra === '') return position
  if (typeof extra === 'string') return [position, extra]
  if (Array.isArray(extra)) return [position, ...extra]
  if (extra && typeof extra === 'object') return {...position, ...(extra as object)}
  return [position, extra]
}

function domFrom(source: Record<string, any> | null | undefined) {
  if (!source) return {}
  const copy: Record<string, any> = {}
  for (const key of Object.keys(source)) {
    if (
      key === 'class' ||
      key === 'style' ||
      key === 'className' ||
      key === 'id' ||
      key === 'ref' ||
      key === 'slots' ||
      key === 'render' ||
      key === 'children'
    ) {
      continue
    }
    copy[key] = source[key]
  }
  return filterDOMProps(copy, {global: true, labelable: false, events: true})
}

/**
 * A color thumb appears within a ColorArea, ColorSlider, or ColorWheel and allows a user to drag to
 * adjust the color value.
 */
export const ColorThumb = defineComponent({
  name: 'ColorThumb',
  inheritAttrs: false,
  props: {
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
    onHoverStart: {type: Function, default: undefined},
    onHoverEnd: {type: Function, default: undefined},
    onHoverChange: {type: Function, default: undefined},
  },
  emits: ['hoverstart', 'hoverend', 'hoverchange'],
  setup(props, {slots, attrs, emit}) {
    const ctx = inject(InternalColorThumbContextKey, null)
    if (!ctx) {
      throw new Error('ColorThumb must be used within a ColorArea, ColorSlider, or ColorWheel')
    }

    const {hoverProps, isHovered} = useHover({
      isDisabled: () => Boolean(ctx.isDisabled),
      onHoverStart: (event) => {
        props.onHoverStart?.(event)
        emit('hoverstart', event)
      },
      onHoverEnd: (event) => {
        props.onHoverEnd?.(event)
        emit('hoverend', event)
      },
      onHoverChange: (value) => {
        props.onHoverChange?.(value)
        emit('hoverchange', value)
      },
    })
    const {isFocused, isFocusVisible, focusProps} = useFocusVisible({
      isDisabled: () => Boolean(ctx.isDisabled),
    })

    return () => {
      const values: ColorThumbRenderProps = {
        color: ctx.state.getDisplayColor(),
        isHovered: isHovered.value,
        isDragging: ctx.state.isDragging,
        isFocused: isFocused.value,
        isFocusVisible: isFocusVisible.value,
        isDisabled: Boolean(ctx.isDisabled),
      }
      const defaultStyle = {
        ...(ctx.thumbProps.style ?? {}),
        backgroundColor: ctx.state.getDisplayColor().toString(),
      }
      const className = mergeClassNames(
        undefined,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-ColorThumb',
      )
      const userStyle = mergeRenderStyle(undefined, props.style ?? (attrs as any).style, {
        ...values,
        defaultStyle,
      } as unknown as Record<string, unknown>)
      return h(
        'div',
        bindDom(
          mergeProps(domFrom(attrs as Record<string, any>), ctx.thumbProps, hoverProps, {
            class: className ?? 'react-aria-ColorThumb',
            style: layerStyle(defaultStyle, userStyle),
            'data-hovered': boolAttr(values.isHovered),
            'data-dragging': boolAttr(values.isDragging),
            'data-focused': boolAttr(values.isFocused),
            'data-focus-visible': boolAttr(values.isFocusVisible),
            'data-disabled': boolAttr(values.isDisabled),
          }),
        ),
        [
          h(
            'input',
            bindDom(
              mergeProps(ctx.xInputProps, focusProps, {
                ref: (el: HTMLInputElement | null) => assignRef(ctx.inputXRef, el),
              }),
            ),
          ),
          ctx.yInputProps
            ? h(
                'input',
                bindDom(
                  mergeProps(ctx.yInputProps, focusProps, {
                    ref: (el: HTMLInputElement | null) => assignRef(ctx.inputYRef, el),
                  }),
                ),
              )
            : null,
          slots.default?.(values),
        ],
      )
    }
  },
})
