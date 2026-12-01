/*
 * Port of `react-aria@3.53.1` `useFocusRing`
 * (`packages/react-aria/src/focus/useFocusRing.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Reuses landed `useFocus` / `useFocusWithin`.
 */

import {ref, type Ref} from 'vue'
import {
  isFocusVisible,
  useFocusVisibleListener,
} from '../interactions/focusVisible'
import {useFocus} from '../interactions/useFocus'
import {useFocusWithin} from '../interactions/useFocusWithin'

export interface AriaFocusRingProps {
  /**
   * Whether to show the focus ring when something
   * inside the container element has focus (true), or
   * only if the container itself has focus (false).
   *
   * @default false
   */
  within?: boolean

  /** Whether the element is a text input. */
  isTextInput?: boolean

  /** Whether the element will be auto focused. */
  autoFocus?: boolean
}

export interface FocusRingAria {
  /** Whether the element is currently focused. */
  isFocused: Ref<boolean>

  /** Whether keyboard focus should be visible. */
  isFocusVisible: Ref<boolean>

  /**
   * Props to apply to the container element with the focus ring.
   * Live plain object from `useFocus` (`onFocus` / `onBlur`) or
   * `useFocusWithin` (`onFocusin` / `onFocusout`) — not a ComputedRef.
   */
  focusProps: Record<string, (e: FocusEvent) => void>
}

/**
 * Determines whether a focus ring should be shown to indicate keyboard focus.
 * Focus rings are visible only when the user is interacting with a keyboard,
 * not with a mouse, touch, or other input methods.
 */
export function useFocusRing(props: AriaFocusRingProps = {}): FocusRingAria {
  const state = {
    isFocused: false,
    isFocusVisible: Boolean(props.autoFocus) || isFocusVisible(),
  }
  const isFocused = ref(false)
  const isFocusVisibleState = ref(state.isFocused && state.isFocusVisible)

  const updateState = () => {
    isFocusVisibleState.value = state.isFocused && state.isFocusVisible
  }

  const onFocusChange = (focused: boolean) => {
    state.isFocused = focused
    state.isFocusVisible = isFocusVisible()
    isFocused.value = focused
    updateState()
  }

  useFocusVisibleListener(
    (visible) => {
      state.isFocusVisible = visible
      updateState()
    },
    [() => props.isTextInput, () => isFocused.value],
    {
      enabled: () => isFocused.value,
      isTextInput: () => props.isTextInput,
    },
  )

  const {focusProps} = useFocus({
    isDisabled: () => !!props.within,
    onFocusChange,
  })

  const {focusWithinProps} = useFocusWithin({
    isDisabled: () => !props.within,
    onFocusWithinChange: onFocusChange,
  })

  // Live plain object: pick focus vs focus-within handlers from current `within`
  // without returning a ComputedRef or a one-time snapshot of handler values.
  const focusPropsOut: Record<string, (e: FocusEvent) => void> = {}
  Object.defineProperties(focusPropsOut, {
    onFocus: {
      get: () => (props.within ? undefined : focusProps.onFocus),
      enumerable: true,
      configurable: true,
    },
    onBlur: {
      get: () => (props.within ? undefined : focusProps.onBlur),
      enumerable: true,
      configurable: true,
    },
    onFocusin: {
      get: () => (props.within ? focusWithinProps.onFocusin : undefined),
      enumerable: true,
      configurable: true,
    },
    onFocusout: {
      get: () => (props.within ? focusWithinProps.onFocusout : undefined),
      enumerable: true,
      configurable: true,
    },
  })

  return {
    isFocused,
    isFocusVisible: isFocusVisibleState,
    focusProps: focusPropsOut,
  }
}
