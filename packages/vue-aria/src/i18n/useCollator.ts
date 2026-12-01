/*
 * Port of `react-aria@3.53.1` `useCollator`
 * (`packages/react-aria/src/i18n/useCollator.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted to Vue. Returns a live collator view so `I18nProvider` locale
 * switches are tracked at `compare` / `resolvedOptions` call time, while
 * keeping the official module-level `Map` cache keyed by
 * `locale + options entries sorted by key`.
 */

import {toValue, type MaybeRefOrGetter} from 'vue'
import {useLocale} from './I18nProvider'

const cache = new Map<string, Intl.Collator>()

function getCollator(locale: string, options?: Intl.CollatorOptions): Intl.Collator {
  const cacheKey =
    locale +
    (options
      ? Object.entries(options)
          .sort((a, b) => (a[0] < b[0] ? -1 : 1))
          .join()
      : '')
  let collator = cache.get(cacheKey)
  if (!collator) {
    collator = new Intl.Collator(locale, options)
    cache.set(cacheKey, collator)
  }
  return collator
}

/**
 * Provides localized string collation for the current locale. Automatically
 * follows the `I18nProvider` locale at call time, and caches collators for
 * performance.
 *
 * @param options - Collator options. May be a getter for live options.
 */
export function useCollator(
  options?: MaybeRefOrGetter<Intl.CollatorOptions | undefined>,
): Intl.Collator {
  const i18n = useLocale()

  const collator = () => getCollator(i18n.locale, toValue(options))

  return {
    compare(a: string, b: string) {
      return collator().compare(a, b)
    },
    resolvedOptions() {
      return collator().resolvedOptions()
    },
  } as Intl.Collator
}
