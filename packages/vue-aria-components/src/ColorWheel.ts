/*
 * Port of `react-aria-components@1.22.1` `ColorWheel`
 * (`packages/react-aria-components/src/ColorWheel.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. ColorWheelTrack consumes ColorWheelTrackContext /
 * ColorWheelStateContext via Symbol.for.
 */

import {
  defineComponent,
  h,
  inject,
  provide,
  ref,
  type InjectionKey,
  type PropType,
} from 'vue'
import {mergeProps} from 'vue-aria'
import {useColorWheel} from 'vue-aria/useColorWheel'
import type {Color} from 'vue-stately/Color'
import {useColorWheelState, type ColorWheelState} from 'vue-stately/useColorWheelState'
import {InternalColorThumbContextKey} from './ColorThumb'
import {
  assignRef,
  bindDom,
  domFrom,
  localClassValue,
  mergeClassNames,
  mergeRenderStyle,
  pick,
  readAriaProp,
  readSlotContext,
} from './toolbarDom'

export interface ColorWheelRenderProps {
  /** Whether the color wheel is disabled. @selector [data-disabled] */
  isDisabled: boolean
  /** State of the color wheel. */
  state: ColorWheelState
}

export interface ColorWheelProps {
  value?: string | Color
  defaultValue?: string | Color
  /** The outer radius of the color wheel. */
  outerRadius: number
  /** The inner radius of the color wheel. */
  innerRadius: number
  isDisabled?: boolean
  name?: string
  form?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  slot?: string
  className?: string | ((values: ColorWheelRenderProps) => string)
  style?: any
  onChange?: (value: Color) => void
  onChangeEnd?: (value: Color) => void
  onChangeend?: (value: Color) => void
}

export const ColorWheelContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorWheelContext',
)
export {ColorWheelContextKey as ColorWheelContext}

export const ColorWheelStateContextKey: InjectionKey<ColorWheelState | null> = Symbol.for(
  'vue-aria-components.ColorWheelStateContext',
)
export {ColorWheelStateContextKey as ColorWheelStateContext}

export interface ColorWheelTrackRenderProps extends ColorWheelRenderProps {}

export interface ColorWheelTrackProps {
  className?: string | ((values: ColorWheelTrackRenderProps) => string)
  style?: any
}

export const ColorWheelTrackContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorWheelTrackContext',
)
export {ColorWheelTrackContextKey as ColorWheelTrackContext}

function boolAttr(value: boolean) {
  return value ? 'true' : undefined
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * A color wheel allows users to adjust the hue of an HSL or HSB color value on a circular track.
 */
export const ColorWheel = defineComponent({
  name: 'ColorWheel',
  inheritAttrs: false,
  props: {
    value: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    defaultValue: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    outerRadius: {type: Number, required: true},
    innerRadius: {type: Number, required: true},
    isDisabled: {type: Boolean, default: undefined},
    name: {type: String, default: undefined},
    form: {type: String, default: undefined},
    id: {type: String, default: undefined},
    'aria-label': {type: String, default: undefined},
    'aria-labelledby': {type: String, default: undefined},
    'aria-describedby': {type: String, default: undefined},
    'aria-details': {type: String, default: undefined},
    slot: {type: String, default: undefined},
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
    onChangeEnd: {type: Function as PropType<(value: Color) => void>, default: undefined},
  },
  emits: ['change', 'changeend'],
  setup(props, {slots, attrs, emit}) {
    const ctxSource = inject(ColorWheelContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))
    const inputRef = ref<HTMLInputElement | null>(null)

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const state = useColorWheelState({
      value: () => pickLocal('value'),
      defaultValue: () => pickLocal('defaultValue'),
      isDisabled: () => pickLocal('isDisabled'),
      onChange: (value) => {
        resolved()?.onChange?.(value)
        emit('change', value)
      },
      onChangeEnd: (value) => {
        resolved()?.onChangeEnd?.(value)
        props.onChangeEnd?.(value)
        emit('changeend', value)
      },
    })

    const aria = useColorWheel(
      {
        outerRadius: () => pickLocal<number>('outerRadius') ?? props.outerRadius,
        innerRadius: () => pickLocal<number>('innerRadius') ?? props.innerRadius,
        isDisabled: () => Boolean(pickLocal('isDisabled')),
        name: () => pickLocal('name'),
        form: () => pickLocal('form'),
        id: () => pickLocal('id'),
        'aria-label': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-label') as any,
        'aria-labelledby': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby') as any,
        'aria-describedby': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-describedby') as any,
        'aria-details': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-details') as any,
      },
      state,
      inputRef,
    )

    const trackCtx: Record<string, any> = {}
    for (const key of Object.keys(aria.trackProps)) {
      defineLive(trackCtx, key, () => aria.trackProps[key])
    }

    const thumbCtx: Record<string, any> = {
      state,
      thumbProps: aria.thumbProps,
      inputXRef: inputRef,
      xInputProps: aria.inputProps,
    }
    defineLive(thumbCtx, 'isDisabled', () => Boolean(pickLocal('isDisabled')))

    provide(ColorWheelStateContextKey, state)
    provide(ColorWheelTrackContextKey, trackCtx)
    provide(InternalColorThumbContextKey, thumbCtx as any)

    return () => {
      const isDisabled = Boolean(pickLocal('isDisabled'))
      const values: ColorWheelRenderProps = {state, isDisabled}
      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-ColorWheel',
      )
      const defaultStyle = {position: 'relative' as const}
      const userStyle = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        {...values, defaultStyle} as unknown as Record<string, unknown>,
      )
      let style: any = defaultStyle
      if (userStyle != null && userStyle !== '') {
        if (typeof userStyle === 'string') style = [defaultStyle, userStyle]
        else if (Array.isArray(userStyle)) style = [defaultStyle, ...userStyle]
        else if (typeof userStyle === 'object') style = {...defaultStyle, ...userStyle}
      }
      return h(
        'div',
        bindDom(
          mergeProps(domFrom(ctx), domFrom(attrs as Record<string, any>), {
            ref: (el: Element | null) => {
              assignRef(ctx?.ref, el)
              assignRef((attrs as any).ref, el)
            },
            slot: props.slot || undefined,
            class: className ?? 'react-aria-ColorWheel',
            style,
            'data-disabled': boolAttr(isDisabled),
          }),
        ),
        slots.default?.(values),
      )
    }
  },
})

/**
 * A color wheel track renders a circular gradient track.
 */
export const ColorWheelTrack = defineComponent({
  name: 'ColorWheelTrack',
  inheritAttrs: false,
  props: {
    className: {type: null as unknown as PropType<any>, default: undefined},
    style: {type: null as unknown as PropType<any>, default: undefined},
  },
  setup(props, {slots, attrs}) {
    const state = inject(ColorWheelStateContextKey, null) as ColorWheelState
    const ctx = inject(ColorWheelTrackContextKey, null)
    return () => {
      const values: ColorWheelTrackRenderProps = {
        isDisabled: state.isDisabled,
        state,
      }
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-ColorWheelTrack',
      )
      const style = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        values as unknown as Record<string, unknown>,
      )
      const rest = {...(ctx ?? {})}
      delete rest.className
      delete rest.class
      delete rest.style
      delete rest.ref
      return h(
        'div',
        bindDom(
          mergeProps(rest, domFrom(attrs as Record<string, any>), {
            ref: (el: Element | null) => assignRef(ctx?.ref, el),
            class: className ?? 'react-aria-ColorWheelTrack',
            style,
            'data-disabled': boolAttr(state.isDisabled),
          }),
        ),
        slots.default?.(values),
      )
    }
  },
})
