/*
 * Port of `react-stately@3.51.0` `useColorPickerState`
 * (`packages/react-stately/src/color/useColorPickerState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Props are read live; returned state uses live getters.
 */

import {toValue, type MaybeRefOrGetter} from 'vue'
import {useControlledState} from '../utils/useControlledState'
import type {Color} from './types'
import {parseColor} from './Color'
import {useColor} from './useColor'

export interface ColorPickerProps {
  /** The current value (controlled). */
  value?: MaybeRefOrGetter<string | Color | undefined>
  /** The default value (uncontrolled). */
  defaultValue?: MaybeRefOrGetter<string | Color | undefined>
  /** Handler that is called when the value changes. */
  onChange?: (value: Color) => void
}

export interface ColorPickerState {
  /** The current color value of the color picker. */
  color: Color
  /** Sets the current color value of the color picker. */
  setColor(color: Color | null): void
}

export function useColorPickerState(props: ColorPickerProps): ColorPickerState {
  const value = useColor(() => toValue(props.value))
  const defaultValue = useColor(() => toValue(props.defaultValue) || '#000000')

  const [color, setColor] = useControlledState<Color>(
    () => value.value || undefined,
    () => defaultValue.value!,
    props.onChange,
  )

  return {
    get color() {
      return color.value
    },
    setColor(next) {
      if (next != null) {
        setColor(next || parseColor('#000000'))
      }
    },
  }
}
