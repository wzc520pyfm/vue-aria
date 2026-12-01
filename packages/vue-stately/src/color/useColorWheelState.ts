/*
 * Port of `react-stately@3.51.0` `useColorWheelState`
 * (`packages/react-stately/src/color/useColorWheelState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Props are read live; returned state uses live getters.
 */

import {computed, ref, toValue, type MaybeRefOrGetter} from 'vue'
import {useControlledState} from '../utils/useControlledState'
import type {Color} from './types'
import {normalizeColor, parseColor} from './Color'

export interface ColorWheelProps {
  /** The current value (controlled). */
  value?: MaybeRefOrGetter<string | Color | undefined>
  /**
   * The default value (uncontrolled).
   * @default 'hsl(0, 100%, 50%)'
   */
  defaultValue?: MaybeRefOrGetter<string | Color | undefined>
  /** Whether the ColorWheel is disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /** Handler that is called when the value changes, as the user drags. */
  onChange?: (value: Color) => void
  /** Handler that is called when the user stops dragging. */
  onChangeEnd?: (value: Color) => void
}

export interface ColorWheelState {
  /** The current color value represented by the color wheel. */
  readonly value: Color
  /** The default color value. */
  readonly defaultValue: Color
  /** Sets the color value represented by the color wheel, and triggers `onChange`. */
  setValue(value: string | Color): void

  /** The current value of the hue channel displayed by the color wheel. */
  readonly hue: number
  /** Sets the hue channel of the current color value and triggers `onChange`. */
  setHue(value: number): void

  /**
   * Sets the hue channel of the current color value based on the given coordinates and radius of
   * the color wheel, and triggers `onChange`.
   */
  setHueFromPoint(x: number, y: number, radius: number): void
  /** Returns the coordinates of the thumb relative to the center point of the color wheel. */
  getThumbPosition(radius: number): {x: number; y: number}

  /** Increments the hue by the given amount (defaults to 1). */
  increment(stepSize?: number): void
  /** Decrements the hue by the given amount (defaults to 1). */
  decrement(stepSize?: number): void

  /** Whether the color wheel is currently being dragged. */
  readonly isDragging: boolean
  /** Sets whether the color wheel is being dragged. */
  setDragging(value: boolean): void
  /** Returns the color that should be displayed in the color wheel instead of `value`. */
  getDisplayColor(): Color
  /** The step value of the hue channel, used when incrementing and decrementing. */
  step: number
  /** The page step value of the hue channel, used when incrementing and decrementing. */
  pageStep: number

  /** Whether the color wheel is disabled. */
  readonly isDisabled: boolean
}

const DEFAULT_COLOR = parseColor('hsl(0, 100%, 50%)')

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step
}

function mod(n: number, m: number) {
  return ((n % m) + m) % m
}

function roundDown(v: number) {
  const r = Math.floor(v)
  if (r === v) {
    return v - 1
  } else {
    return r
  }
}

function degToRad(deg: number) {
  return (deg * Math.PI) / 180
}

function radToDeg(rad: number) {
  return (rad * 180) / Math.PI
}

// 0deg = 3 o'clock. increases clockwise
function angleToCartesian(angle: number, radius: number): {x: number; y: number} {
  const rad = degToRad(360 - angle + 90)
  const x = Math.sin(rad) * radius
  const y = Math.cos(rad) * radius
  return {x, y}
}

function cartesianToAngle(x: number, y: number, radius: number): number {
  const deg = radToDeg(Math.atan2(y / radius, x / radius))
  return (deg + 360) % 360
}

/**
 * Provides state management for a color wheel component.
 * Color wheels allow users to adjust the hue of an HSL or HSB color value on a circular track.
 */
export function useColorWheelState(props: ColorWheelProps): ColorWheelState {
  const [stateValue, setValueState] = useControlledState<Color>(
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

  const initialValue = stateValue.value
  const value = computed(() => {
    const colorSpace = stateValue.value.getColorSpace()
    return colorSpace === 'hsl' || colorSpace === 'hsb'
      ? stateValue.value
      : stateValue.value.toFormat('hsl')
  })

  const valueRef: {current: Color} = {current: value.value}
  const setColorValue = (next: Color) => {
    valueRef.current = next
    setValueState(next)
  }

  const channelRange = computed(() => value.value.getChannelRange('hue'))
  const isDragging = ref(false)
  const isDraggingRef = {current: false}

  const hue = computed(() => value.value.getChannelValue('hue'))

  function setHue(v: number) {
    if (v > 360) {
      // Make sure you can always get back to 0.
      v = 0
    }
    v = roundToStep(mod(v, 360), channelRange.value.step)
    if (hue.value !== v) {
      setColorValue(value.value.withChannelValue('hue', v))
    }
  }

  return {
    get value() {
      return value.value
    },
    get defaultValue() {
      return toValue(props.value) !== undefined
        ? initialValue
        : (() => {
            const d = toValue(props.defaultValue)
            return d != null ? normalizeColor(d) : DEFAULT_COLOR
          })()
    },
    get step() {
      return channelRange.value.step
    },
    get pageStep() {
      return channelRange.value.pageSize
    },
    setValue(v) {
      setColorValue(normalizeColor(v))
    },
    get hue() {
      return hue.value
    },
    setHue,
    setHueFromPoint(x, y, radius) {
      setHue(cartesianToAngle(x, y, radius))
    },
    getThumbPosition(radius) {
      return angleToCartesian(value.value.getChannelValue('hue'), radius)
    },
    increment(stepSize = 1) {
      const {minValue: minValueX, maxValue: maxValueX, step} = channelRange.value
      const s = Math.max(stepSize, step)
      let newValue = hue.value + s
      if (newValue >= maxValueX) {
        // Make sure you can always get back to 0.
        newValue = minValueX
      }
      setHue(roundToStep(mod(newValue, 360), s))
    },
    decrement(stepSize = 1) {
      const {step} = channelRange.value
      const s = Math.max(stepSize, step)
      if (hue.value === 0) {
        // We can't just subtract step because this might be the case:
        // |(previous step) - 0| < step size
        setHue(roundDown(360 / s) * s)
      } else {
        setHue(roundToStep(mod(hue.value - s, 360), s))
      }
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
      return value.value
        .toFormat('hsl')
        .withChannelValue('saturation', 100)
        .withChannelValue('lightness', 50)
        .withChannelValue('alpha', 1)
    },
    get isDisabled() {
      return Boolean(toValue(props.isDisabled))
    },
  }
}
