/*
 * Minimal internal port of synthetic link opening from
 * `packages/react-aria/src/utils/openLink.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 * Native navigation only — RouterProvider is intentionally omitted.
 * Private — not part of the public surface.
 */

export interface SyntheticLinkModifiers {
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

/**
 * Opens a synthetic link from an element that carries `data-href` (or a real
 * anchor). Used by Tag `href` / `data-href` navigation with
 * `linkBehavior: 'override'`.
 */
export function openSyntheticLink(
  target: Element,
  modifiers: SyntheticLinkModifiers = {},
): void {
  const open = (link: HTMLAnchorElement) => {
    const {metaKey, ctrlKey, altKey, shiftKey} = modifiers
    const event = new MouseEvent('click', {
      metaKey: !!metaKey,
      ctrlKey: !!ctrlKey,
      altKey: !!altKey,
      shiftKey: !!shiftKey,
      detail: 1,
      bubbles: true,
      cancelable: true,
    })
    ;(openSyntheticLink as any).isOpening = true
    link.dispatchEvent(event)
    ;(openSyntheticLink as any).isOpening = false
  }

  if (target instanceof HTMLAnchorElement) {
    open(target)
    return
  }
  if (!target.hasAttribute('data-href')) return

  const link = document.createElement('a')
  link.href = target.getAttribute('data-href')!
  if (target.hasAttribute('data-target')) {
    link.target = target.getAttribute('data-target')!
  }
  if (target.hasAttribute('data-rel')) {
    link.rel = target.getAttribute('data-rel')!
  }
  if (target.hasAttribute('data-download')) {
    link.download = target.getAttribute('data-download')!
  }
  if (target.hasAttribute('data-ping')) {
    link.ping = target.getAttribute('data-ping')!
  }
  if (target.hasAttribute('data-referrer-policy')) {
    link.referrerPolicy = target.getAttribute('data-referrer-policy')!
  }
  target.appendChild(link)
  open(link)
  target.removeChild(link)
}

;(openSyntheticLink as any).isOpening = false

/** Props for a non-anchor element that should behave like a link. */
export function getSyntheticLinkProps(props: {
  href?: string
  target?: string
  rel?: string
  download?: string | boolean
  ping?: string
  referrerPolicy?: string
}): Record<string, string | undefined> {
  return {
    'data-href': props.href || undefined,
    'data-target': props.target,
    'data-rel': props.rel,
    'data-download':
      props.download == null
        ? undefined
        : typeof props.download === 'boolean'
          ? props.download
            ? ''
            : undefined
          : String(props.download),
    'data-ping': props.ping,
    'data-referrer-policy': props.referrerPolicy,
  }
}
