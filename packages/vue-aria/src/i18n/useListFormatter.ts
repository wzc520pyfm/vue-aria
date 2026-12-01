/*
 * Port of `react-aria@3.53.1` `useListFormatter`
 * (`packages/react-aria/src/i18n/useListFormatter.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted to Vue. Official uses `useMemo` with no Map cache; this returns a
 * live list-formatter view that re-reads `useLocale().locale` and options at
 * `format` / `formatToParts` / `resolvedOptions` call time.
 */

import {toValue, type MaybeRefOrGetter} from 'vue'
import {useLocale} from './I18nProvider'

/**
 * Provides localized list formatting for the current locale. Automatically
 * follows the `I18nProvider` locale at call time.
 *
 * @param options - Formatting options. May be a getter for live options.
 */
export function useListFormatter(
  options: MaybeRefOrGetter<Intl.ListFormatOptions | undefined> = {},
): Intl.ListFormat {
  const i18n = useLocale()

  const formatter = () => new Intl.ListFormat(i18n.locale, toValue(options) ?? {})

  return {
    format(value: Iterable<string>) {
      return formatter().format(value)
    },
    formatToParts(value: Iterable<string>) {
      return formatter().formatToParts(value)
    },
    resolvedOptions() {
      return formatter().resolvedOptions()
    },
  } as Intl.ListFormat
}
