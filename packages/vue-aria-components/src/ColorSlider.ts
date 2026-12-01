/*
 * Port of `react-aria-components@1.22.1` `ColorSlider`
 * (`packages/react-aria-components/src/ColorSlider.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Composes existing SliderTrack / SliderOutput via
 * Symbol.for Slider* contexts. Does not change Slider source logic.
 */

import {
  defineComponent,
  Fragment,
  h,
  inject,
  isVNode,
  provide,
  ref,
  type InjectionKey,
  type PropType,
  type VNode,
  type VNodeChild,
} from 'vue'
import {mergeProps} from 'vue-aria'
import {useLocale} from 'vue-aria/I18nProvider'
import {useColorSlider} from 'vue-aria/useColorSlider'
import type {Color, ColorChannel, ColorSpace} from 'vue-stately/Color'
import {
  useColorSliderState,
  type ColorSliderState,
} from 'vue-stately/useColorSliderState'
import type {Orientation} from 'vue-aria/useSlider'
import {LabelContextKey} from './context'
import {InternalColorThumbContextKey} from './ColorThumb'
import {
  SliderOutputContextKey,
  SliderStateContextKey,
  SliderTrackContextKey,
} from './Slider'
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

export interface ColorSliderRenderProps {
  /** The orientation of the color slider. @selector [data-orientation] */
  orientation: Orientation
  /** Whether the color slider is disabled. @selector [data-disabled] */
  isDisabled: boolean
  /** State of the color slider. */
  state: ColorSliderState
}

export interface ColorSliderProps {
  value?: string | Color
  defaultValue?: string | Color
  channel: ColorChannel
  colorSpace?: ColorSpace
  orientation?: Orientation
  isDisabled?: boolean
  id?: string
  name?: string
  form?: string
  label?: unknown
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  slot?: string
  className?: string | ((values: ColorSliderRenderProps) => string)
  style?: any
  onChange?: (value: Color) => void
  onChangeEnd?: (value: Color) => void
  onChangeend?: (value: Color) => void
}

export const ColorSliderContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.ColorSliderContext',
)
export {ColorSliderContextKey as ColorSliderContext}

export const ColorSliderStateContextKey: InjectionKey<ColorSliderState | null> = Symbol.for(
  'vue-aria-components.ColorSliderStateContext',
)
export {ColorSliderStateContextKey as ColorSliderStateContext}

function flatten(v: VNodeChild): VNode[] {
  if (v == null || typeof v === 'boolean') return []
  if (Array.isArray(v)) return v.flatMap(flatten)
  if (isVNode(v)) {
    if (v.type === Fragment) return flatten(v.children as VNodeChild)
    return [v]
  }
  return []
}

function componentName(v: VNode) {
  const type = v.type as {name?: string; __name?: string} | string
  if (!type || typeof type === 'string') return null
  return type.name || type.__name || null
}

function hasLabelNode(v: VNodeChild): boolean {
  return flatten(v).some((node) => componentName(node) === 'Label')
}

function boolAttr(value: boolean) {
  return value ? 'true' : undefined
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * A color slider allows users to adjust an individual channel of a color value.
 */
export const ColorSlider = defineComponent({
  name: 'ColorSlider',
  inheritAttrs: false,
  props: {
    value: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    defaultValue: {type: null as unknown as PropType<string | Color | undefined>, default: undefined},
    channel: {type: String as PropType<ColorChannel>, required: true},
    colorSpace: {type: String as PropType<ColorSpace | undefined>, default: undefined},
    orientation: {type: String as PropType<Orientation | undefined>, default: undefined},
    isDisabled: {type: Boolean, default: undefined},
    id: {type: String, default: undefined},
    name: {type: String, default: undefined},
    form: {type: String, default: undefined},
    label: {default: undefined},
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
    const ctxSource = inject(ColorSliderContextKey, null)
    const resolved = () =>
      readSlotContext(ctxSource, props.slot ?? ((attrs as any).slot as string | undefined))
    const locale = useLocale()
    const hasLabel = ref(false)
    const trackRef = ref<HTMLElement | null>(null)
    const inputRef = ref<HTMLInputElement | null>(null)
    const labelRef = ref<Element | null>(null)

    const pickLocal = <T,>(key: string): T | undefined =>
      pick((props as any)[key] as T | undefined, resolved(), key)

    const state = useColorSliderState({
      value: () => pickLocal('value'),
      defaultValue: () => pickLocal('defaultValue'),
      channel: () => pickLocal<ColorChannel>('channel') ?? props.channel,
      colorSpace: () => pickLocal('colorSpace'),
      orientation: () => pickLocal('orientation'),
      isDisabled: () => pickLocal('isDisabled'),
      locale: () => locale.locale,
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

    const aria = useColorSlider(
      {
        channel: () => pickLocal<ColorChannel>('channel') ?? props.channel,
        colorSpace: () => pickLocal('colorSpace'),
        orientation: () => pickLocal('orientation'),
        isDisabled: () => Boolean(pickLocal('isDisabled')),
        id: () => pickLocal('id'),
        name: () => pickLocal('name'),
        form: () => pickLocal('form'),
        label: () => {
          if (
            readAriaProp(props as any, attrs as any, resolved(), 'aria-label') ||
            readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby')
          ) {
            return undefined
          }
          return hasLabel.value || pickLocal('label') || undefined
        },
        'aria-label': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-label') as any,
        'aria-labelledby': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-labelledby') as any,
        'aria-describedby': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-describedby') as any,
        'aria-details': () =>
          readAriaProp(props as any, attrs as any, resolved(), 'aria-details') as any,
        trackRef,
        inputRef,
      },
      state,
    )

    const labelCtx: Record<string, any> = {ref: labelRef}
    for (const key of Object.keys(aria.labelProps)) {
      defineLive(labelCtx, key, () => aria.labelProps[key])
    }
    // Official sets children to the channel name for Label composition.
    defineLive(labelCtx, 'children', () =>
      state.value.getChannelName(
        pickLocal<ColorChannel>('channel') ?? props.channel,
        locale.locale,
      ),
    )

    const trackCtx: Record<string, any> = {ref: trackRef}
    for (const key of Object.keys(aria.trackProps)) {
      defineLive(trackCtx, key, () => aria.trackProps[key])
    }

    const outputCtx: Record<string, any> = {}
    for (const key of Object.keys(aria.outputProps)) {
      defineLive(outputCtx, key, () => aria.outputProps[key])
    }

    const thumbCtx: Record<string, any> = {
      state,
      thumbProps: aria.thumbProps,
      inputXRef: inputRef,
      xInputProps: aria.inputProps,
    }
    defineLive(thumbCtx, 'isDisabled', () => Boolean(pickLocal('isDisabled')))

    provide(ColorSliderStateContextKey, state)
    provide(SliderStateContextKey, state)
    provide(SliderTrackContextKey, trackCtx)
    provide(SliderOutputContextKey, outputCtx)
    provide(LabelContextKey, labelCtx)
    provide(InternalColorThumbContextKey, thumbCtx as any)

    return () => {
      const values: ColorSliderRenderProps = {
        orientation: state.orientation,
        isDisabled: state.isDisabled,
        state,
      }
      const children = slots.default?.(values)
      const labelled = hasLabelNode(children)
      if (hasLabel.value !== labelled) hasLabel.value = labelled

      const ctx = resolved()
      const className = mergeClassNames(
        ctx?.className,
        localClassValue(props, attrs as Record<string, any>),
        values,
        'react-aria-ColorSlider',
      )
      const style = mergeRenderStyle(
        ctx?.style,
        props.style ?? (attrs as any).style,
        values as unknown as Record<string, unknown>,
      )
      return h(
        'div',
        bindDom(
          mergeProps(domFrom(ctx), domFrom(attrs as Record<string, any>), {
            ref: (el: Element | null) => {
              assignRef(ctx?.ref, el)
              assignRef((attrs as any).ref, el)
            },
            slot: props.slot || undefined,
            class: className ?? 'react-aria-ColorSlider',
            style,
            'data-orientation': state.orientation,
            'data-disabled': boolAttr(state.isDisabled),
          }),
        ),
        children,
      )
    }
  },
})
