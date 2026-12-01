/*
 * Port of `react-aria@3.53.1` `useLink`
 * (`packages/react-aria/src/link/useLink.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue live getters. Native `<a href>` navigation only —
 * RouterProvider / client navigate / useHref are intentionally omitted
 * (official default RouterContext.isNative === true; handleLinkClick does
 * not intercept without a custom router).
 */

import {toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import {useFocusable} from '../interactions/useFocusable'
import {usePress, type PressEvent, type PressEvents} from '../interactions/press'
import {filterDOMProps} from '../utils/filterDOMProps'
import {mergeProps} from '../utils/mergeProps'

export interface LinkProps extends PressEvents {
  /** Whether the element should receive focus on render. */
  autoFocus?: MaybeRefOrGetter<boolean | undefined>
  /** Whether the element should be excluded from the tab order. */
  excludeFromTabOrder?: MaybeRefOrGetter<boolean | undefined>
  /**
   * The native click event handler.
   * @deprecated use `onPress` instead.
   */
  onClick?: (e: MouseEvent) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onFocusChange?: (isFocused: boolean) => void
  onKeyDown?: (e: KeyboardEvent) => void
  onKeyUp?: (e: KeyboardEvent) => void
}

export interface AriaLinkProps extends LinkProps {
  /** A URL to link to. */
  href?: MaybeRefOrGetter<string | undefined>
  /** The target window for the link. */
  target?: MaybeRefOrGetter<string | undefined>
  /** The relationship between the linked resource and the current page. */
  rel?: MaybeRefOrGetter<string | undefined>
  /** Causes the browser to treat the linked URL as a download. */
  download?: MaybeRefOrGetter<string | boolean | undefined>
  /** A space-separated list of URLs to ping when the link is followed. */
  ping?: MaybeRefOrGetter<string | undefined>
  /** How much of the referrer to send when following the link. */
  referrerPolicy?: MaybeRefOrGetter<string | undefined>
  /**
   * Indicates whether this element represents the current item within a
   * container or set of related elements.
   */
  'aria-current'?: MaybeRefOrGetter<
    boolean | 'true' | 'false' | 'page' | 'step' | 'location' | 'date' | 'time' | undefined
  >
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
  id?: MaybeRefOrGetter<string | undefined>
}

export interface AriaLinkOptions extends AriaLinkProps {
  /** Whether the link is disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /**
   * The HTML element used to render the link, e.g. 'a', or 'span'.
   * @default 'a'
   */
  elementType?: MaybeRefOrGetter<string | undefined>
}

export interface LinkAria {
  /** Props for the link element. Plain object with live getters. */
  linkProps: Record<string, any>
  /** Whether the link is currently pressed. */
  isPressed: import('vue').Ref<boolean>
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Provides the behavior and accessibility implementation for a link component.
 * A link allows a user to navigate to another page or resource within a web page
 * or application.
 */
export function useLink(
  props: AriaLinkOptions,
  ref?: Ref<HTMLElement | null> | undefined,
): LinkAria {
  const isDisabled = () => Boolean(toValue(props.isDisabled))
  const elementType = () => toValue(props.elementType) ?? 'a'

  const {focusableProps} = useFocusable(
    {
      isDisabled,
      autoFocus: () => Boolean(toValue(props.autoFocus)),
      excludeFromTabOrder: () => Boolean(toValue(props.excludeFromTabOrder)),
      onFocus: (e) => props.onFocus?.(e),
      onBlur: (e) => props.onBlur?.(e),
      onFocusChange: (focused) => props.onFocusChange?.(focused),
      onKeyDown: (e) => props.onKeyDown?.(e),
      onKeyUp: (e) => props.onKeyUp?.(e),
    },
    ref,
  )

  const {pressProps, isPressed} = usePress({
    isDisabled,
    onPress: (e: PressEvent) => props.onPress?.(e),
    onPressStart: (e) => props.onPressStart?.(e),
    onPressEnd: (e) => props.onPressEnd?.(e),
    onPressUp: (e) => props.onPressUp?.(e),
    onPressChange: (pressed) => props.onPressChange?.(pressed),
    onClick: (e) => props.onClick?.(e),
  })

  const domProps = filterDOMProps(
    {
      id: toValue(props.id),
      'aria-label': toValue(props['aria-label']),
      'aria-labelledby': toValue(props['aria-labelledby']),
      'aria-describedby': toValue(props['aria-describedby']),
      'aria-details': toValue(props['aria-details']),
    },
    {labelable: true},
  )

  const linkProps = mergeProps(domProps, focusableProps, pressProps)

  defineLive(linkProps, 'role', () => (elementType() !== 'a' ? 'link' : undefined))
  // useFocusable already exposes live tabIndex; for non-anchors keep that.
  // When disabled, clear tabIndex (focusable already does). No extra override.

  defineLive(linkProps, 'aria-disabled', () => (isDisabled() ? true : undefined))
  defineLive(linkProps, 'aria-current', () => toValue(props['aria-current']))

  // Native link DOM attributes (no useHref / RouterProvider rewrite).
  defineLive(linkProps, 'href', () => {
    const href = toValue(props.href)
    return href != null && href !== '' ? href : undefined
  })
  defineLive(linkProps, 'target', () => toValue(props.target))
  defineLive(linkProps, 'rel', () => toValue(props.rel))
  defineLive(linkProps, 'download', () => {
    const d = toValue(props.download)
    if (d == null || d === false) return undefined
    return typeof d === 'boolean' ? '' : d
  })
  defineLive(linkProps, 'ping', () => toValue(props.ping))
  defineLive(linkProps, 'referrerPolicy', () => toValue(props.referrerPolicy))
  defineLive(linkProps, 'id', () => toValue(props.id))
  defineLive(linkProps, 'aria-label', () => toValue(props['aria-label']))
  defineLive(linkProps, 'aria-labelledby', () => toValue(props['aria-labelledby']))
  defineLive(linkProps, 'aria-describedby', () => toValue(props['aria-describedby']))
  defineLive(linkProps, 'aria-details', () => toValue(props['aria-details']))

  return {linkProps, isPressed}
}
