/*
 * Port of `react-aria@3.53.1` `useColorField`
 * (`packages/react-aria/src/color/useColorField.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. All returned `*Props` are plain objects with live getters
 * (never ComputedRefs). Enter commits synchronously then calls
 * `commitValidation` (no React `flushSync`). Wheel steps only when focus is
 * within the field and the field is not disabled/read-only/`isWheelDisabled`.
 */

import type {ColorFieldProps, ColorFieldState} from 'vue-stately/useColorFieldState'
import {ref, toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import {useFocusWithin} from '../interactions/useFocusWithin'
import {useFormattedTextField} from '../textfield/useFormattedTextField'
import {useFormReset} from '../utils/useFormReset'
import {useFormValidation} from '../form/useFormValidation'
import {useId} from '../utils/useId'
import {useKeyboard} from '../interactions/useKeyboard'
import {useScrollWheel} from '../interactions/useScrollWheel'
import {useSpinButton} from '../spinbutton/useSpinButton'
import {mergeProps} from '../utils/mergeProps'

export interface AriaColorFieldProps extends ColorFieldProps {
  /** Enables or disables changing the value with scroll. */
  isWheelDisabled?: MaybeRefOrGetter<boolean | undefined>
  onKeyDown?: (e: KeyboardEvent) => void
  onKeyUp?: (e: KeyboardEvent) => void
}

export interface ColorFieldAria {
  /** Props for the label element. Plain object with live getters. */
  labelProps: Record<string, any>
  /** Props for the input element. Plain object with live getters. */
  inputProps: Record<string, any>
  /** Props for the text field's description element, if any. */
  descriptionProps: Record<string, any>
  /** Props for the text field's error message element, if any. */
  errorMessageProps: Record<string, any>
  /** Whether the color field is invalid. Live — see getter. */
  isInvalid: boolean
  validationErrors: string[]
  validationDetails: Record<string, any>
}

/**
 * Provides the behavior and accessibility implementation for a color field component.
 * Color fields allow users to enter and adjust a hex color value.
 */
export function useColorField(
  props: AriaColorFieldProps,
  state: ColorFieldState,
  inputRef: Ref<HTMLInputElement | null>,
): ColorFieldAria {
  const {
    increment,
    decrement,
    incrementToMax,
    decrementToMin,
    commit,
    commitValidation,
  } = state

  const isDisabled = () => Boolean(toValue(props.isDisabled))
  const isReadOnly = () => Boolean(toValue(props.isReadOnly))
  const isWheelDisabled = () => Boolean(toValue(props.isWheelDisabled))
  const validationBehavior = () => toValue(props.validationBehavior) ?? 'aria'

  const generatedId = useId()
  const inputId = () => toValue(props.id) ?? generatedId.value

  const {spinButtonProps} = useSpinButton({
    isDisabled: () => isDisabled(),
    isReadOnly: () => isReadOnly(),
    isRequired: () => Boolean(toValue(props.isRequired)),
    maxValue: 0xffffff,
    minValue: 0,
    onIncrement: increment,
    onIncrementToMax: incrementToMax,
    onDecrement: decrement,
    onDecrementToMin: decrementToMin,
    value: () => (state.colorValue ? state.colorValue.toHexInt() : undefined),
    textValue: () => (state.colorValue ? state.colorValue.toString('hex') : undefined),
  })

  const isFocusWithin = ref(false)
  const {focusWithinProps} = useFocusWithin({
    isDisabled: () => isDisabled(),
    onFocusWithinChange: (value: boolean) => {
      isFocusWithin.value = value
    },
  })

  const onWheel = (e: {deltaX: number; deltaY: number}) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) {
      return
    }
    if (e.deltaY > 0) {
      increment()
    } else if (e.deltaY < 0) {
      decrement()
    }
  }
  const scrollingDisabled = () =>
    isWheelDisabled() || isDisabled() || isReadOnly() || !isFocusWithin.value
  useScrollWheel({onScroll: onWheel, isDisabled: scrollingDisabled}, inputRef)

  const {keyboardProps} = useKeyboard({
    isDisabled: () => isDisabled() || isReadOnly(),
    shortcuts: {
      Enter: () => {
        // Official uses flushSync before commitValidation; Vue state updates
        // are synchronous so commit then commitValidation is enough.
        commit()
        commitValidation()
        return {shouldPreventDefault: false}
      },
    },
    onKeyDown: (e) => props.onKeyDown?.(e),
    onKeyUp: (e) => props.onKeyUp?.(e),
  })

  const onChange = (value: string) => {
    if (state.validate(value)) {
      state.setInputValue(value)
    }
  }

  const {
    labelProps,
    inputProps: textFieldPropsFromHook,
    descriptionProps,
    errorMessageProps,
  } = useFormattedTextField(
    {
      id: () => inputId(),
      label: () => toValue(props.label),
      description: () => toValue(props.description),
      errorMessage: () => toValue(props.errorMessage),
      autoFocus: () => toValue(props.autoFocus),
      isDisabled: () => isDisabled(),
      isReadOnly: () => isReadOnly(),
      isRequired: () => Boolean(toValue(props.isRequired)),
      isInvalid: () => state.displayValidation.isInvalid,
      validationState: () => toValue(props.validationState),
      validationBehavior,
      'aria-label': () => toValue(props['aria-label']),
      'aria-labelledby': () => toValue(props['aria-labelledby']),
      'aria-describedby': () => toValue(props['aria-describedby']),
      value: () => state.inputValue,
      // Intentionally invalid value that will be ignored by onChange during form reset.
      // This is handled separately via useFormReset below.
      defaultValue: '!',
      autoComplete: 'off',
      type: 'text',
      onChange,
      onBlur: (e: FocusEvent) => props.onBlur?.(e),
      onFocus: (e: FocusEvent) => props.onFocus?.(e),
      onFocusChange: (v: boolean) => props.onFocusChange?.(v),
      validate: undefined,
      name: () => toValue(props.name),
      form: () => toValue(props.form),
      placeholder: () => toValue(props.placeholder),
    } as any,
    {
      validate: (value: string) => state.validate(value),
      setInputValue: (value: string) => state.setInputValue(value),
    },
    inputRef,
  )

  useFormReset(
    inputRef,
    () => state.defaultColorValue,
    (value) => state.setColorValue(value as any),
  )
  useFormValidation(
    {
      validationBehavior,
      focus() {
        inputRef.value?.focus()
      },
    },
    state,
    inputRef,
  )

  const inputProps: Record<string, any> = mergeProps(
    keyboardProps,
    textFieldPropsFromHook as any,
    spinButtonProps,
    focusWithinProps as any,
    {
      role: 'textbox',
      'aria-valuemax': null,
      'aria-valuemin': null,
      'aria-valuenow': null,
      'aria-valuetext': null,
      autoCorrect: 'off',
      spellCheck: 'false',
      // Chained after text-field onBlur (which already forwards props.onBlur).
      onBlur: () => {
        commit()
      },
    },
  )

  if (validationBehavior() === 'native') {
    Object.defineProperty(inputProps, 'aria-required', {
      value: undefined,
      enumerable: true,
      configurable: true,
      writable: true,
    })
  }

  const out: ColorFieldAria = {
    inputProps,
    labelProps,
    descriptionProps,
    errorMessageProps,
    isInvalid: state.displayValidation.isInvalid,
    validationErrors: state.displayValidation.validationErrors,
    validationDetails: state.displayValidation.validationDetails,
  }
  Object.defineProperties(out, {
    isInvalid: {get: () => state.displayValidation.isInvalid, enumerable: true},
    validationErrors: {get: () => state.displayValidation.validationErrors, enumerable: true},
    validationDetails: {get: () => state.displayValidation.validationDetails, enumerable: true},
  })
  return out
}
