/*
 * Port of `react-stately@3.51.0` `useColorChannelFieldState`
 * (`packages/react-stately/src/color/useColorChannelFieldState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Does not spread NumberFieldState (that would snapshot getters).
 */

import {computed, toValue, type MaybeRefOrGetter} from 'vue'
import {
  useNumberFieldState,
  type NumberFieldState,
} from '../numberfield/useNumberFieldState'
import {useControlledState} from '../utils/useControlledState'
import type {Color, ColorChannel, ColorSpace} from './types'
import {useColor} from './useColor'
import type {ColorFieldProps} from './useColorFieldState'

export interface ColorChannelFieldProps extends ColorFieldProps {
  colorSpace?: MaybeRefOrGetter<ColorSpace | undefined>
  channel: MaybeRefOrGetter<ColorChannel>
}

export interface ColorChannelFieldStateOptions extends ColorChannelFieldProps {
  locale: MaybeRefOrGetter<string>
}

export interface ColorChannelFieldState extends NumberFieldState {
  /** The current value of the field. */
  colorValue: Color
  /** The default value of the field. */
  defaultColorValue: Color | null
  /** Sets the color value of the field. */
  setColorValue(value: Color | null): void
}

/**
 * Provides state management for a color channel field, allowing users to edit the
 * value of an individual color channel.
 */
export function useColorChannelFieldState(
  props: ColorChannelFieldStateOptions,
): ColorChannelFieldState {
  const parsedValue = useColor(() => toValue(props.value))
  const parsedDefaultValue = useColor(() => toValue(props.defaultValue))

  const [colorValue, setColor] = useControlledState<Color | null>(
    () => {
      const raw = toValue(props.value)
      if (raw === undefined) return undefined
      return parsedValue.value ?? null
    },
    () => parsedDefaultValue.value ?? null,
    props.onChange,
  )

  const black = useColor('#000')
  const color = computed(() => {
    const colorSpace = toValue(props.colorSpace)
    const nonNullColorValue = colorValue.value || black.value!
    return colorSpace && nonNullColorValue
      ? nonNullColorValue.toFormat(colorSpace)
      : nonNullColorValue
  })

  const initialColorValue = colorValue.value
  const defaultColorValue = computed(() => parsedDefaultValue.value ?? initialColorValue)
  const defaultColor = computed(() => {
    const colorSpace = toValue(props.colorSpace)
    const d = defaultColorValue.value
    const nonNull = d || black.value!
    return colorSpace && nonNull ? nonNull.toFormat(colorSpace) : nonNull
  })

  const channel = () => toValue(props.channel)
  const value = computed(() => color.value.getChannelValue(channel()))
  const range = computed(() => color.value.getChannelRange(channel()))
  const formatOptions = computed(() => color.value.getChannelFormatOptions(channel()))
  const multiplier = computed(() =>
    formatOptions.value.style === 'percent' && range.value.maxValue === 100 ? 100 : 1,
  )

  const numberFieldState = useNumberFieldState({
    locale: () => toValue(props.locale),
    value: () => (colorValue.value === null ? NaN : value.value / multiplier.value),
    defaultValue: () =>
      defaultColorValue.value === null
        ? NaN
        : defaultColor.value.getChannelValue(channel()) / multiplier.value,
    onChange: (v) => {
      if (!Number.isNaN(v)) {
        setColor(color.value.withChannelValue(channel(), v * multiplier.value))
      } else {
        setColor(null)
      }
    },
    minValue: () => range.value.minValue / multiplier.value,
    maxValue: () => range.value.maxValue / multiplier.value,
    step: () => range.value.step / multiplier.value,
    formatOptions: () => formatOptions.value,
    isDisabled: () => toValue(props.isDisabled),
    isReadOnly: () => toValue(props.isReadOnly),
    isRequired: () => toValue(props.isRequired),
    validationBehavior: () => toValue(props.validationBehavior),
    isInvalid: () => toValue(props.isInvalid),
    validationState: () => toValue(props.validationState),
    name: () => toValue(props.name),
  })

  // Live-forward NumberFieldState getters — never `{...numberFieldState}`.
  const descriptors = Object.getOwnPropertyDescriptors(numberFieldState)
  const out = Object.defineProperties({}, descriptors) as ColorChannelFieldState
  Object.defineProperty(out, 'colorValue', {
    get: () => color.value,
    enumerable: true,
    configurable: true,
  })
  Object.defineProperty(out, 'defaultColorValue', {
    get: () => defaultColorValue.value,
    enumerable: true,
    configurable: true,
  })
  Object.defineProperty(out, 'setColorValue', {
    value: setColor,
    enumerable: true,
    configurable: true,
    writable: true,
  })
  return out
}
