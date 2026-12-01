/*
 * Port of `react-aria@3.53.1` `useColorSwatch`
 * (`packages/react-aria/src/color/useColorSwatch.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Returned colorSwatchProps are a plain object with live getters.
 */

import type {Color} from 'vue-stately/Color'
import {parseColor} from 'vue-stately/Color'
import {computed, toValue, type MaybeRefOrGetter} from 'vue'
import {filterDOMProps} from '../utils/filterDOMProps'
import {useId} from '../utils/useId'
import {useLocale} from '../i18n/I18nProvider'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import colorStrings from '../i18n/colorStrings'

export interface AriaColorSwatchProps {
  /** The color value to display in the swatch. */
  color?: MaybeRefOrGetter<string | Color | undefined>
  /**
   * A localized accessible name for the color.
   * By default, a description is generated from the color value,
   * but this can be overridden if you have a more specific color
   * name (e.g. Pantone colors).
   */
  colorName?: MaybeRefOrGetter<string | undefined>
  id?: MaybeRefOrGetter<string | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
}

export interface ColorSwatchAria {
  /** Props for the color swatch element. Plain object with live getters. */
  colorSwatchProps: Record<string, any>
  /** The parsed color value of the swatch. Live — see getter. */
  color: Color
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Provides the accessibility implementation for a color swatch component.
 * A color swatch displays a preview of a selected color.
 */
export function useColorSwatch(props: AriaColorSwatchProps): ColorSwatchAria {
  const locale = useLocale()
  const stringFormatter = useLocalizedStringFormatter(colorStrings as any, '@react-aria/color')
  const generatedId = useId()

  const color = computed(() => {
    const raw = toValue(props.color) || '#fff0'
    return typeof raw === 'string' ? parseColor(raw) : raw
  })

  const resolvedColorName = () => {
    const override = toValue(props.colorName)
    if (override) return override
    const c = color.value
    return c.getChannelValue('alpha') === 0
      ? stringFormatter.format('transparent')
      : c.getColorName(locale.locale)
  }

  const id = () => toValue(props.id) ?? generatedId.value

  const colorSwatchProps: Record<string, any> = {}
  // Start from filtered DOM props for any static extras, then overlay live getters.
  const staticDom = filterDOMProps(
    {
      id: undefined,
      'aria-label': undefined,
      'aria-labelledby': undefined,
      'aria-describedby': toValue(props['aria-describedby']),
      'aria-details': toValue(props['aria-details']),
    },
    {labelable: true},
  )
  Object.assign(colorSwatchProps, staticDom)
  colorSwatchProps.role = 'img'
  defineLive(colorSwatchProps, 'id', () => id())
  defineLive(colorSwatchProps, 'aria-roledescription', () => stringFormatter.format('colorSwatch'))
  defineLive(colorSwatchProps, 'aria-label', () =>
    [resolvedColorName(), toValue(props['aria-label']) || ''].filter(Boolean).join(', '),
  )
  defineLive(colorSwatchProps, 'aria-labelledby', () => {
    const labelledBy = toValue(props['aria-labelledby'])
    return labelledBy ? `${id()} ${labelledBy}` : undefined
  })
  defineLive(colorSwatchProps, 'aria-describedby', () => toValue(props['aria-describedby']))
  defineLive(colorSwatchProps, 'aria-details', () => toValue(props['aria-details']))
  defineLive(colorSwatchProps, 'style', () => ({
    backgroundColor: color.value.toString('css'),
    forcedColorAdjust: 'none',
  }))

  const out: ColorSwatchAria = {
    colorSwatchProps,
    color: color.value,
  }
  Object.defineProperty(out, 'color', {
    get: () => color.value,
    enumerable: true,
  })
  return out
}
