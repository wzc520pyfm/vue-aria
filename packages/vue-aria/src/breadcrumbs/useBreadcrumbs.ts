/*
 * Port of `react-aria@3.53.1` `useBreadcrumbs`
 * (`packages/react-aria/src/breadcrumbs/useBreadcrumbs.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue live getters. Default aria-label comes from the official
 * breadcrumbs i18n pack (34 locales).
 */

import {toValue, type MaybeRefOrGetter} from 'vue'
import {filterDOMProps} from '../utils/filterDOMProps'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import breadcrumbStrings from '../i18n/breadcrumbStrings'

export interface AriaBreadcrumbsProps {
  id?: MaybeRefOrGetter<string | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
}

export interface BreadcrumbsAria {
  /** Props for the breadcrumbs navigation element. Plain object with live getters. */
  navProps: Record<string, any>
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Provides the behavior and accessibility implementation for a breadcrumbs component.
 * Breadcrumbs display a hierarchy of links to the current page or resource in an application.
 */
export function useBreadcrumbs(props: AriaBreadcrumbsProps = {}): BreadcrumbsAria {
  const strings = useLocalizedStringFormatter(
    breadcrumbStrings as any,
    '@react-aria/breadcrumbs',
  )

  const navProps: Record<string, any> = {
    ...filterDOMProps(
      {
        id: toValue(props.id),
        'aria-labelledby': toValue(props['aria-labelledby']),
        'aria-describedby': toValue(props['aria-describedby']),
        'aria-details': toValue(props['aria-details']),
      },
      {labelable: true},
    ),
  }

  defineLive(navProps, 'id', () => toValue(props.id))
  defineLive(navProps, 'aria-label', () => {
    const ariaLabel = toValue(props['aria-label'])
    return ariaLabel || strings.format('breadcrumbs')
  })
  defineLive(navProps, 'aria-labelledby', () => toValue(props['aria-labelledby']))
  defineLive(navProps, 'aria-describedby', () => toValue(props['aria-describedby']))
  defineLive(navProps, 'aria-details', () => toValue(props['aria-details']))

  return {navProps}
}
