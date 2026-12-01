/*
 * Port of `react-aria@3.53.1` `useColorChannelField`
 * (`packages/react-aria/src/color/useColorChannelField.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Wraps `useNumberField` with value/defaultValue/onChange/
 * validate cleared and a default aria-label from the channel name.
 */

import type {
  ColorChannelFieldProps,
  ColorChannelFieldState,
} from 'vue-stately/useColorFieldState'
import {toValue, type Ref} from 'vue'
import {useLocale} from '../i18n/I18nProvider'
import {useNumberField, type NumberFieldAria} from '../numberfield/useNumberField'

export interface AriaColorChannelFieldProps extends ColorChannelFieldProps {}
export interface ColorChannelFieldAria extends NumberFieldAria {}

/**
 * Provides the behavior and accessibility implementation for a color channel field, allowing users
 * to edit the value of an individual color channel.
 */
export function useColorChannelField(
  props: AriaColorChannelFieldProps,
  state: ColorChannelFieldState,
  inputRef: Ref<HTMLInputElement | null>,
): ColorChannelFieldAria {
  const locale = useLocale()
  return useNumberField(
    {
      ...props,
      value: undefined,
      defaultValue: undefined,
      onChange: undefined,
      validate: undefined,
      // Provide a default aria-label if no other label is provided.
      'aria-label': () => {
        const ariaLabel = toValue(props['aria-label'])
        if (ariaLabel) return ariaLabel
        if (toValue(props.label) || toValue(props['aria-labelledby'])) {
          return undefined
        }
        return state.colorValue.getChannelName(toValue(props.channel), locale.locale)
      },
    } as any,
    state,
    inputRef,
  )
}
