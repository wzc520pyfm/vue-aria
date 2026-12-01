/*
 * Port of `react-stately@3.51.0` `useColorFieldState`
 * (`packages/react-stately/src/color/useColorFieldState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Props are read live; returned state uses live getters.
 */

import {computed, ref, toValue, watch, type MaybeRefOrGetter} from 'vue'
import {
  useFormValidationState,
  type FormValidationState,
} from '../form/useFormValidationState'
import {useControlledState} from '../utils/useControlledState'
import type {Color} from './types'
import {parseColor} from './Color'
import {useColor} from './useColor'

export interface ColorFieldProps {
  /** The current value (controlled). */
  value?: MaybeRefOrGetter<string | Color | null | undefined>
  /** The default value (uncontrolled). */
  defaultValue?: MaybeRefOrGetter<string | Color | null | undefined>
  /** Handler that is called when the value changes. */
  onChange?: (color: Color | null) => void
  /** Whether the field is disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /** Whether the field can be selected but not changed by the user. */
  isReadOnly?: MaybeRefOrGetter<boolean | undefined>
  /** Whether user input is required on the input before form submission. */
  isRequired?: MaybeRefOrGetter<boolean | undefined>
  /**
   * Whether to use native HTML form validation to prevent form submission
   * when the value is missing or invalid, or mark the field as invalid via ARIA.
   * @default 'aria'
   */
  validationBehavior?: MaybeRefOrGetter<'native' | 'aria' | undefined>
  /**
   * A function that returns an error message if the value is invalid, or `true` if valid.
   */
  validate?: (value: Color | null) => true | string | string[] | null | undefined
  /** Whether the value is invalid according to application logic. */
  isInvalid?: MaybeRefOrGetter<boolean | undefined>
  /**
   * The current validation state of the field.
   * @deprecated Use `isInvalid` instead.
   */
  validationState?: MaybeRefOrGetter<'valid' | 'invalid' | undefined>
  /** Temporary text that occupies the text input when it is empty. */
  placeholder?: MaybeRefOrGetter<string | undefined>
  /** The label for the field. */
  label?: MaybeRefOrGetter<unknown>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  id?: MaybeRefOrGetter<string | undefined>
  name?: MaybeRefOrGetter<string | undefined>
  form?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  description?: MaybeRefOrGetter<unknown>
  errorMessage?: MaybeRefOrGetter<unknown>
  autoFocus?: MaybeRefOrGetter<boolean | undefined>
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onFocusChange?: (isFocused: boolean) => void
}

export interface ColorFieldState extends FormValidationState {
  /**
   * The current text value of the input. Updated as the user types,
   * and formatted according to `formatOptions` on blur.
   */
  readonly inputValue: string
  /**
   * The currently parsed color value, or null if the field is empty.
   * Updated based on the `inputValue` as the user types.
   */
  readonly colorValue: Color | null
  /** The default value of the color field. */
  readonly defaultColorValue: Color | null
  /** Sets the color value of the field. */
  setColorValue(value: Color | null): void
  /** Sets the current text value of the input. */
  setInputValue(value: string): void
  /**
   * Updates the input value based on the currently parsed color value.
   * Typically this is called when the field is blurred.
   */
  commit(): void
  /** Increments the current input value to the next step boundary, and fires `onChange`. */
  increment(): void
  /** Decrements the current input value to the next step boundary, and fires `onChange`. */
  decrement(): void
  /** Sets the current value to the maximum color value, and fires `onChange`. */
  incrementToMax(): void
  /** Sets the current value to the minimum color value, and fires `onChange`. */
  decrementToMin(): void
  /**
   * Validates a user input string. Values can be partially entered, and may be valid even if they
   * cannot currently be parsed to a color. Can be used to implement validation as a user types.
   */
  validate(value: string): boolean
}

const MIN_COLOR = parseColor('#000000')
const MAX_COLOR = parseColor('#FFFFFF')
const MIN_COLOR_INT = MIN_COLOR.toHexInt()
const MAX_COLOR_INT = MAX_COLOR.toHexInt()

/**
 * Provides state management for a color field component. Color fields allow
 * users to enter and adjust a hex color value.
 */
export function useColorFieldState(props: ColorFieldProps): ColorFieldState {
  const step = MIN_COLOR.getChannelRange('red').step

  const parsedValueProp = useColor(() => toValue(props.value))
  const initialDefaultValue = useColor(() => toValue(props.defaultValue))

  const [colorValue, setColorValue] = useControlledState<Color | null>(
    () => {
      const v = parsedValueProp.value
      // Controlled `undefined` means uncontrolled; `null` is an empty controlled value.
      return toValue(props.value) === undefined ? undefined : (v ?? null)
    },
    () => initialDefaultValue.value ?? null,
    props.onChange,
  )

  const initialValue = colorValue.value
  const inputValue = ref(
    (toValue(props.value) != null || toValue(props.defaultValue) != null) && colorValue.value
      ? colorValue.value.toString('hex')
      : '',
  )

  const validation = useFormValidationState({
    value: () => colorValue.value,
    isInvalid: () => toValue(props.isInvalid),
    validationState: () => toValue(props.validationState),
    name: () => toValue(props.name),
    validate: (val) => props.validate?.(val) as any,
    validationBehavior: () => toValue(props.validationBehavior),
  })

  const safelySetColorValue = (newColor: Color | null) => {
    if (!colorValue.value || !newColor) {
      setColorValue(newColor)
      return
    }
    if (newColor.toHexInt() !== colorValue.value.toHexInt()) {
      setColorValue(newColor)
      return
    }
  }

  // Official render-time prev-value sync → Vue watch.
  const prevValue = ref(colorValue.value)
  watch(
    colorValue,
    (next) => {
      if (prevValue.value !== next) {
        inputValue.value = next ? next.toString('hex') : ''
        prevValue.value = next
      }
    },
    {flush: 'sync'},
  )

  const parsedValue = computed(() => {
    let color: Color | null
    try {
      const raw = inputValue.value
      color = parseColor(raw.startsWith('#') ? raw : `#${raw}`)
    } catch {
      color = null
    }
    return color
  })

  const commit = () => {
    if (!inputValue.value.length) {
      safelySetColorValue(null)
      if (toValue(props.value) === undefined || colorValue.value === null) {
        inputValue.value = ''
      } else {
        inputValue.value = colorValue.value.toString('hex')
      }
      return
    }

    if (parsedValue.value == null) {
      inputValue.value = colorValue.value ? colorValue.value.toString('hex') : ''
      return
    }

    safelySetColorValue(parsedValue.value)
    let newColorValue = ''
    if (colorValue.value) {
      newColorValue = colorValue.value.toString('hex')
    }
    inputValue.value = newColorValue
    validation.commitValidation()
  }

  const increment = () => {
    const newValue = addColorValue(parsedValue.value, step)
    if (newValue === colorValue.value) {
      inputValue.value = newValue.toString('hex')
    }
    safelySetColorValue(newValue)
    validation.commitValidation()
  }

  const decrement = () => {
    const newValue = addColorValue(parsedValue.value, -step)
    if (newValue === colorValue.value) {
      inputValue.value = newValue.toString('hex')
    }
    safelySetColorValue(newValue)
    validation.commitValidation()
  }

  const incrementToMax = () => safelySetColorValue(MAX_COLOR)
  const decrementToMin = () => safelySetColorValue(MIN_COLOR)

  const validate = (value: string) => value === '' || !!value.match(/^#?[0-9a-f]{0,6}$/i)?.[0]

  return {
    get realtimeValidation() {
      return validation.realtimeValidation
    },
    get displayValidation() {
      return validation.displayValidation
    },
    updateValidation: (result) => validation.updateValidation(result),
    resetValidation: () => validation.resetValidation(),
    commitValidation: () => validation.commitValidation(),
    validate,
    get colorValue() {
      return colorValue.value
    },
    get defaultColorValue() {
      return initialDefaultValue.value ?? initialValue
    },
    setColorValue,
    get inputValue() {
      return inputValue.value
    },
    setInputValue: (value: string) => {
      inputValue.value = value
    },
    commit,
    increment,
    incrementToMax,
    decrement,
    decrementToMin,
  }
}

function addColorValue(color: Color | null, step: number) {
  let newColor = color ? color : MIN_COLOR
  const colorInt = newColor.toHexInt()

  const clampInt = Math.min(Math.max(colorInt + step, MIN_COLOR_INT), MAX_COLOR_INT)
  if (clampInt !== colorInt) {
    const newColorString = `#${clampInt.toString(16).padStart(6, '0').toUpperCase()}`
    newColor = parseColor(newColorString)
  }
  return newColor
}
