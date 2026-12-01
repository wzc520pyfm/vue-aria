/*
 * Port of `react-aria@3.53.1` `useBreadcrumbItem`
 * (`packages/react-aria/src/breadcrumbs/useBreadcrumbItem.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue live getters. Restores `aria-current` on the current item
 * after useLink disables it for navigation.
 */

import {toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import {useLink, type AriaLinkProps} from '../link/useLink'
import {mergeProps} from '../utils/mergeProps'

export interface BreadcrumbItemProps extends AriaLinkProps {
  /** Whether the breadcrumb item represents the current page. */
  isCurrent?: MaybeRefOrGetter<boolean | undefined>
  /**
   * The type of current location the breadcrumb item represents, if `isCurrent` is true.
   * @default 'page'
   */
  'aria-current'?: MaybeRefOrGetter<
    'page' | 'step' | 'location' | 'date' | 'time' | boolean | 'true' | 'false' | undefined
  >
  /** Whether the breadcrumb item is disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /** The contents of the breadcrumb item. */
  children?: unknown
}

export interface AriaBreadcrumbItemProps extends BreadcrumbItemProps {
  /**
   * The HTML element used to render the breadcrumb link, e.g. 'a', or 'span'.
   * @default 'a'
   */
  elementType?: MaybeRefOrGetter<string | undefined>
}

export interface BreadcrumbItemAria {
  /** Props for the breadcrumb item link element. Plain object with live getters. */
  itemProps: Record<string, any>
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Provides the behavior and accessibility implementation for an item in a breadcrumbs component.
 * See `useBreadcrumbs` for details about breadcrumbs.
 */
export function useBreadcrumbItem(
  props: AriaBreadcrumbItemProps,
  ref?: Ref<HTMLElement | null> | undefined,
): BreadcrumbItemAria {
  const isCurrent = () => Boolean(toValue(props.isCurrent))
  const isDisabled = () => Boolean(toValue(props.isDisabled))
  const elementType = () => toValue(props.elementType) ?? 'a'
  const isHeading = () => /^h[1-6]$/.test(elementType())

  const {linkProps} = useLink(
    {
      ...props,
      isDisabled: () => isDisabled() || isCurrent(),
      elementType,
    },
    ref,
  )

  // Official: heading elements skip link props; otherwise start from linkProps.
  const itemProps = mergeProps(linkProps)

  defineLive(itemProps, 'aria-disabled', () => {
    // Official spreads linkProps after a raw `isDisabled` seed; linkProps wins and
    // reflects `isDisabled || isCurrent` from the useLink call above.
    return isDisabled() || isCurrent() ? true : undefined
  })

  defineLive(itemProps, 'aria-current', () => {
    if (!isCurrent()) return undefined
    return toValue(props['aria-current']) || 'page'
  })

  defineLive(itemProps, 'tabIndex', () => {
    if (isHeading()) return undefined
    if (isCurrent()) {
      // isCurrent sets isDisabled for the link, so restore tabIndex for autoFocus.
      return toValue(props.autoFocus) ? -1 : undefined
    }
    return linkProps.tabIndex
  })

  defineLive(itemProps, 'role', () => {
    if (isHeading()) return undefined
    return linkProps.role
  })

  // Strip interaction handlers for heading element types (official skips linkProps).
  for (const key of Object.keys(itemProps)) {
    if (!key.startsWith('on')) continue
    const original = itemProps[key]
    if (typeof original !== 'function') continue
    itemProps[key] = (...args: any[]) => {
      if (isHeading()) return
      return original(...args)
    }
  }

  return {itemProps}
}
