/*
 * Port of `react-stately@3.51.0` `useColorSliderState`
 * (`packages/react-stately/src/color/useColorSliderState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Does not spread SliderState (that would snapshot getters).
 */

import {computed, toValue, type MaybeRefOrGetter} from 'vue'
import {
  useSliderState,
  type SliderNumberFormatter,
  type SliderProps,
  type SliderState,
} from '../slider/useSliderState'
import {useControlledState} from '../utils/useControlledState'
import type {Color, ColorChannel, ColorSpace} from './types'
import {normalizeColor, parseColor} from './Color'

export interface ColorSliderProps extends Omit<
  SliderProps<string | Color>,
  'minValue' | 'maxValue' | 'step' | 'onChange' | 'onChangeEnd'
> {
  /**
   * The color space that the slider operates in. The `channel` must be in this color space.
   * If not provided, this defaults to the color space of the `color` or `defaultColor` value.
   */
  colorSpace?: MaybeRefOrGetter<ColorSpace | undefined>
  /** The color channel that the slider manipulates. */
  channel: MaybeRefOrGetter<ColorChannel>
  /** Handler that is called when the value changes, as the user drags. */
  onChange?: (value: Color) => void
  /** Handler that is called when the user stops dragging. */
  onChangeEnd?: (value: Color) => void
}

export interface ColorSliderState extends SliderState {
  /** The current color value represented by the color slider. */
  readonly value: Color
  /** Sets the current color value. If a string is passed, it will be parsed to a Color. */
  setValue(value: string | Color): void
  /**
   * Returns the color that should be displayed in the slider instead of `value` or the optional
   * parameter.
   */
  getDisplayColor(): Color
  /** Whether the color slider is currently being dragged. */
  readonly isDragging: boolean
}

export interface ColorSliderStateOptions extends ColorSliderProps {
  /** The locale to use for formatting the color channel value. */
  locale: MaybeRefOrGetter<string>
}

/**
 * Provides state management for a color slider component.
 * Color sliders allow users to adjust an individual channel of a color value.
 */
export function useColorSliderState(props: ColorSliderStateOptions): ColorSliderState {
  if (toValue(props.value) == null && toValue(props.defaultValue) == null) {
    throw new Error('useColorSliderState requires a value or defaultValue')
  }

  const [colorValue, setColor] = useControlledState<Color>(
    () => {
      const v = toValue(props.value)
      return v == null ? undefined : normalizeColor(v)
    },
    () => normalizeColor(toValue(props.defaultValue)!),
    props.onChange,
  )

  const color = computed(() => {
    const colorSpace = toValue(props.colorSpace)
    return colorSpace && colorValue.value ? colorValue.value.toFormat(colorSpace) : colorValue.value
  })

  const initialValue = colorValue.value
  const defaultColorValue = computed(
    () => {
      const d = toValue(props.defaultValue)
      return d != null ? normalizeColor(d) : initialValue
    },
  )
  const defaultColor = computed(() => {
    const colorSpace = toValue(props.colorSpace)
    const d = defaultColorValue.value
    return colorSpace && d ? d.toFormat(colorSpace) : d
  })

  const channel = () => toValue(props.channel)
  // Intl.NumberFormat implements formatRange in modern runtimes; cast to the
  // slider formatter contract (official passes `new Intl.NumberFormat()` too).
  const numberFormatter = new Intl.NumberFormat() as unknown as SliderNumberFormatter

  const sliderState = useSliderState({
    minValue: () => color.value.getChannelRange(channel()).minValue,
    maxValue: () => color.value.getChannelRange(channel()).maxValue,
    step: () => color.value.getChannelRange(channel()).step,
    orientation: () => toValue(props.orientation),
    isDisabled: () => toValue(props.isDisabled),
    label: () => toValue(props.label),
    'aria-label': () => toValue(props['aria-label']),
    'aria-labelledby': () => toValue(props['aria-labelledby']),
    numberFormatter,
    value: () => color.value.getChannelValue(channel()),
    defaultValue: () => defaultColor.value.getChannelValue(channel()),
    onChange(v) {
      setColor(color.value.withChannelValue(channel(), v as number))
    },
    onChangeEnd(v) {
      if (props.onChangeEnd) {
        props.onChangeEnd(color.value.withChannelValue(channel(), v as number))
      }
    },
  })

  const descriptors = Object.getOwnPropertyDescriptors(sliderState)
  const out = Object.defineProperties({}, descriptors) as ColorSliderState

  Object.defineProperty(out, 'value', {
    get: () => color.value,
    enumerable: true,
    configurable: true,
  })
  Object.defineProperty(out, 'setValue', {
    value: (value: string | Color) => {
      setColor(normalizeColor(value))
    },
    enumerable: true,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(out, 'getDisplayColor', {
    value: () => {
      switch (channel()) {
        case 'hue':
          return parseColor(`hsl(${color.value.getChannelValue('hue')}, 100%, 50%)`)
        case 'lightness':
        case 'brightness':
        case 'saturation':
        case 'red':
        case 'green':
        case 'blue':
          return color.value.withChannelValue('alpha', 1)
        case 'alpha':
          return color.value
        default:
          throw new Error('Unknown color channel: ' + channel())
      }
    },
    enumerable: true,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(out, 'getThumbValueLabel', {
    value: (_index?: number) => color.value.formatChannelValue(channel(), toValue(props.locale)),
    enumerable: true,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(out, 'getFormattedValue', {
    value: (_value?: number | number[]) =>
      color.value.formatChannelValue(channel(), toValue(props.locale)),
    enumerable: true,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(out, 'step', {
    get: () => color.value.getChannelRange(channel()).step,
    enumerable: true,
    configurable: true,
  })
  Object.defineProperty(out, 'pageSize', {
    get: () => color.value.getChannelRange(channel()).pageSize,
    enumerable: true,
    configurable: true,
  })
  Object.defineProperty(out, 'isDragging', {
    get: () => sliderState.isThumbDragging(0),
    enumerable: true,
    configurable: true,
  })

  return out
}
