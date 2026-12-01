/*
 * Port of `react-aria-components@1.22.1` `ColorArea`
 * (`packages/react-aria-components/src/ColorArea.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Provides InternalColorThumbContext via Symbol.for.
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
import {useColorArea} from 'vue-aria/useColorArea'
import type {Color, ColorChannel, ColorSpace} from 'vue-stately/Color'
import {useColorAreaState, type ColorAreaState} from 'vue-stately/useColorAreaState'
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

export interface ColorAreaRenderProps {
  /** Whether the color area is disabled. @selector [data-disabled] */
  isDisabled: boolean
  /** State of the color area. */
  state: ColorAreaState
}

export interface ColorAreaProps {
  value?: string | Color
  defaultValue?: string | Color
  xChannel?: ColorChannel
  yChannel?: ColorChannel
  colorSpace?: ColorSpace
  isDisabled?: boolean
  xName?: string
  yName?: string
  form?: string
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  slot?: string
  className?: string | ((values: ColorAreaRenderProps) => string)
  style?: any
  onChange?: (value: Color) => void
  onChangeEnd?: (value: Color) => void
  onChangeend?: (value: Color) => void
}

export const ColorAreaContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorAreaContext',
)
export {ColorAreaContextKey as ColorAreaContext}

export const ColorAreaStateContextKey: InjectionKey<ColorAreaState | null> = Symbol.for(
  'vue-aria-components.ColorAreaStateContext',
)
export {ColorAreaStateContextKey as ColorAreaStateContext}

function boolAttr(value: boolean) {
  return value ? 'true' : undefined
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

function layerStyle(base: Record<string, unknown>, extra: unknown) {
  if (extra == null || extra === '') return base
  if (typeof extra === 'string') return [base, extra]
  if (Array.isArray(extra)) return [base, ...extra]
  if (extra && typeof extra === 'object') return {...base, ...(extra as object)}
  return [base, extra]
}

/**
 * A color area allows users to adjust two channels of an RGB, HSL or HSB color value against a
 * two-dimensional gradient background.
 */
export const ColorArea = defineComponent({
  name: 'ColorArea',
  inheritAttrs: false,
  props: {
    value: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    defaultValue: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    xChannel: {type: String as PropType<ColorChannel | undefined>, default: undefined},
    yChannel: {type: String as PropType<ColorChannel | undefined>, default: undefined},
    colorSpace: {type: String as PropType<ColorSpace | undefined>, default: undefined},
    isDisabled: {type: Boolean, default: undefined},
    xName: {type: String, default: undefined},
    yName: {type: String, default: undefined},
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
    const ctxSource = inject(ColorAreaContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))
    const inputXRef = ref<HTMLInputElement | null>(null)
    const inputYRef = ref<HTMLInputElement | null>(null)
    const containerRef = ref<Element | null>(null)

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const state = useColorAreaState({
      value: () => pickLocal('value'),
      defaultValue: () => pickLocal('defaultValue'),
      xChannel: () => pickLocal('xChannel'),
      yChannel: () => pickLocal('yChannel'),
      colorSpace: () => pickLocal('colorSpace'),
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

    const aria = useColorArea(
      {
        xChannel: () => pickLocal('xChannel'),
        yChannel: () => pickLocal('yChannel'),
        colorSpace: () => pickLocal('colorSpace'),
        isDisabled: () => Boolean(pickLocal('isDisabled')),
        xName: () => pickLocal('xName'),
        yName: () => pickLocal('yName'),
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
        inputXRef,
        inputYRef,
        containerRef,
      },
      state,
    )

    const thumbCtx: Record<string, any> = {
      state,
      thumbProps: aria.thumbProps,
      inputXRef,
      inputYRef,
      xInputProps: aria.xInputProps,
      yInputProps: aria.yInputProps,
    }
    defineLive(thumbCtx, 'isDisabled', () => Boolean(pickLocal('isDisabled')))

    provide(ColorAreaStateContextKey, state)
    provide(InternalColorThumbContextKey, thumbCtx as any)

    return () => {
      const isDisabled = Boolean(pickLocal('isDisabled'))
      const values: ColorAreaRenderProps = {state, isDisabled}
      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-ColorArea',
      )
      const defaultStyle = {...(aria.colorAreaProps.style ?? {})}
      const userStyle = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        {...values, defaultStyle} as unknown as Record<string, unknown>,
      )
      return h(
        'div',
        bindDom(
          mergeProps(
            domFrom(ctx),
            domFrom(attrs as Record<string, any>),
            aria.colorAreaProps,
            {
              ref: (el: Element | null) => {
                containerRef.value = el
                assignRef(ctx?.ref, el)
                assignRef((attrs as any).ref, el)
              },
              slot: props.slot || undefined,
              class: className ?? 'react-aria-ColorArea',
              style: layerStyle(defaultStyle, userStyle),
              'data-disabled': boolAttr(isDisabled),
            },
          ),
        ),
        slots.default?.(values),
      )
    }
  },
})
