/*
 * Port of `react-stately@3.51.0` `useColorAreaState`
 * (`packages/react-stately/src/color/useColorAreaState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Props are read live; returned state uses live getters.
 */

import {computed, ref, toValue, type MaybeRefOrGetter} from 'vue'
import {clamp, snapValueToStep} from '../utils/number'
import {useControlledState} from '../utils/useControlledState'
import type {Color, ColorChannel, ColorSpace} from './types'
import {normalizeColor, parseColor} from './Color'

export interface ColorAreaProps {
  /** The current value (controlled). */
  value?: MaybeRefOrGetter<string | Color | undefined>
  /** The default value (uncontrolled). */
  defaultValue?: MaybeRefOrGetter<string | Color | undefined>
  /**
   * The color space that the color area operates in. The `xChannel` and `yChannel` must be in this
   * color space. If not provided, this defaults to the color space of the `color` or `defaultColor`
   * value.
   */
  colorSpace?: MaybeRefOrGetter<ColorSpace | undefined>
  /** Color channel for the horizontal axis. */
  xChannel?: MaybeRefOrGetter<ColorChannel | undefined>
  /** Color channel for the vertical axis. */
  yChannel?: MaybeRefOrGetter<ColorChannel | undefined>
  /** Whether the ColorArea is disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /** Handler that is called when the value changes, as the user drags. */
  onChange?: (value: Color) => void
  /** Handler that is called when the user stops dragging. */
  onChangeEnd?: (value: Color) => void
}

export interface ColorAreaState {
  /** The current color value displayed by the color area. */
  readonly value: Color
  /** The default value of the color area. */
  readonly defaultValue: Color
  /** Sets the current color value. If a string is passed, it will be parsed to a Color. */
  setValue(value: string | Color): void

  /** The current value of the horizontal axis channel displayed by the color area. */
  xValue: number
  /**
   * Sets the value for the horizontal axis channel displayed by the color area, and triggers
   * `onChange`.
   */
  setXValue(value: number): void

  /** The current value of the vertical axis channel displayed by the color area. */
  yValue: number
  /**
   * Sets the value for the vertical axis channel displayed by the color area, and triggers
   * `onChange`.
   */
  setYValue(value: number): void

  /**
   * Sets the x and y channels of the current color value based on a percentage of the width and
   * height of the color area, and triggers `onChange`.
   */
  setColorFromPoint(x: number, y: number): void
  /**
   * Returns the coordinates of the thumb relative to the upper left corner of the color area as a
   * percentage.
   */
  getThumbPosition(): {x: number; y: number}

  /** Increments the value of the horizontal axis channel by the channel step or page amount. */
  incrementX(stepSize?: number): void
  /** Decrements the value of the horizontal axis channel by the channel step or page amount. */
  decrementX(stepSize?: number): void

  /** Increments the value of the vertical axis channel by the channel step or page amount. */
  incrementY(stepSize?: number): void
  /** Decrements the value of the vertical axis channel by the channel step or page amount. */
  decrementY(stepSize?: number): void

  /** Whether the color area is currently being dragged. */
  readonly isDragging: boolean
  /** Sets whether the color area is being dragged. */
  setDragging(value: boolean): void

  /** Returns the xChannel, yChannel and zChannel names based on the color value. */
  channels: {xChannel: ColorChannel; yChannel: ColorChannel; zChannel: ColorChannel}
  /** The step value of the xChannel, used when incrementing and decrementing. */
  xChannelStep: number
  /** The step value of the yChannel, used when incrementing and decrementing. */
  yChannelStep: number
  /** The page step value of the xChannel, used when incrementing and decrementing. */
  xChannelPageStep: number
  /** The page step value of the yChannel, used when incrementing and decrementing. */
  yChannelPageStep: number

  /** Returns the color that should be displayed in the color area thumb instead of `value`. */
  getDisplayColor(): Color
}

const DEFAULT_COLOR = parseColor('#ffffff')

/**
 * Provides state management for a color area component. Color area allows users to adjust two
 * channels of an HSL, HSB or RGB color value against a two-dimensional gradient background.
 */
export function useColorAreaState(props: ColorAreaProps): ColorAreaState {
  const [colorValue, setColorState] = useControlledState<Color>(
    () => {
      const v = toValue(props.value)
      return v == null ? undefined : normalizeColor(v)
    },
    () => {
      const d = toValue(props.defaultValue)
      return d != null ? normalizeColor(d) : DEFAULT_COLOR
    },
    props.onChange,
  )

  const initialValue = colorValue.value
  const color = computed(() => {
    const colorSpace = toValue(props.colorSpace)
    return colorSpace && colorValue.value ? colorValue.value.toFormat(colorSpace) : colorValue.value
  })

  const valueRef: {current: Color} = {current: color.value}
  const setColor = (next: Color) => {
    valueRef.current = next
    setColorState(next)
  }

  const channels = computed(() =>
    color.value.getColorSpaceAxes({
      xChannel: toValue(props.xChannel),
      yChannel: toValue(props.yChannel),
    }),
  )

  const xChannelRange = computed(() => color.value.getChannelRange(channels.value.xChannel))
  const yChannelRange = computed(() => color.value.getChannelRange(channels.value.yChannel))

  const isDragging = ref(false)
  const isDraggingRef = {current: false}

  const xValue = computed(() => color.value.getChannelValue(channels.value.xChannel))
  const yValue = computed(() => color.value.getChannelValue(channels.value.yChannel))

  const setXValue = (v: number) => {
    if (v === xValue.value) {
      return
    }
    setColor(color.value.withChannelValue(channels.value.xChannel, v))
  }
  const setYValue = (v: number) => {
    if (v === yValue.value) {
      return
    }
    setColor(color.value.withChannelValue(channels.value.yChannel, v))
  }

  return {
    get channels() {
      return channels.value
    },
    get xChannelStep() {
      return xChannelRange.value.step
    },
    get yChannelStep() {
      return yChannelRange.value.step
    },
    get xChannelPageStep() {
      return xChannelRange.value.pageSize
    },
    get yChannelPageStep() {
      return yChannelRange.value.pageSize
    },
    get value() {
      return color.value
    },
    get defaultValue() {
      return toValue(props.value) !== undefined
        ? initialValue
        : (() => {
            const d = toValue(props.defaultValue)
            return d != null ? normalizeColor(d) : DEFAULT_COLOR
          })()
    },
    setValue(value) {
      setColor(normalizeColor(value))
    },
    get xValue() {
      return xValue.value
    },
    setXValue,
    get yValue() {
      return yValue.value
    },
    setYValue,
    setColorFromPoint(x: number, y: number) {
      const {minValue: minValueX, maxValue: maxValueX, step: stepX} = xChannelRange.value
      const {minValue: minValueY, maxValue: maxValueY, step: stepY} = yChannelRange.value
      let newXValue = minValueX + clamp(x, 0, 1) * (maxValueX - minValueX)
      let newYValue = minValueY + (1 - clamp(y, 0, 1)) * (maxValueY - minValueY)
      let newColor: Color | undefined
      if (newXValue !== xValue.value) {
        newXValue = snapValueToStep(newXValue, minValueX, maxValueX, stepX)
        newColor = color.value.withChannelValue(channels.value.xChannel, newXValue)
      }
      if (newYValue !== yValue.value) {
        newYValue = snapValueToStep(newYValue, minValueY, maxValueY, stepY)
        newColor = (newColor || color.value).withChannelValue(channels.value.yChannel, newYValue)
      }
      if (newColor) {
        setColor(newColor)
      }
    },
    getThumbPosition() {
      const {minValue: minValueX, maxValue: maxValueX} = xChannelRange.value
      const {minValue: minValueY, maxValue: maxValueY} = yChannelRange.value
      const x = (xValue.value - minValueX) / (maxValueX - minValueX)
      const y = 1 - (yValue.value - minValueY) / (maxValueY - minValueY)
      return {x, y}
    },
    incrementX(stepSize = 1) {
      const {minValue: minValueX, maxValue: maxValueX, step: stepX} = xChannelRange.value
      setXValue(
        xValue.value + stepSize > maxValueX
          ? maxValueX
          : snapValueToStep(xValue.value + stepSize, minValueX, maxValueX, stepX),
      )
    },
    incrementY(stepSize = 1) {
      const {minValue: minValueY, maxValue: maxValueY, step: stepY} = yChannelRange.value
      setYValue(
        yValue.value + stepSize > maxValueY
          ? maxValueY
          : snapValueToStep(yValue.value + stepSize, minValueY, maxValueY, stepY),
      )
    },
    decrementX(stepSize = 1) {
      const {minValue: minValueX, maxValue: maxValueX, step: stepX} = xChannelRange.value
      setXValue(snapValueToStep(xValue.value - stepSize, minValueX, maxValueX, stepX))
    },
    decrementY(stepSize = 1) {
      const {minValue: minValueY, maxValue: maxValueY, step: stepY} = yChannelRange.value
      setYValue(snapValueToStep(yValue.value - stepSize, minValueY, maxValueY, stepY))
    },
    setDragging(next) {
      const wasDragging = isDraggingRef.current
      isDraggingRef.current = next

      if (props.onChangeEnd && !next && wasDragging) {
        props.onChangeEnd(valueRef.current)
      }

      isDragging.value = next
    },
    get isDragging() {
      return isDragging.value
    },
    getDisplayColor() {
      return color.value.withChannelValue('alpha', 1)
    },
  }
}
