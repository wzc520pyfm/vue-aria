/*
 * Isolated `isVirtualClick` from
 * `packages/react-aria/src/utils/isVirtualEvent.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 * Private — do not port `isVirtualPointerEvent` in this slice.
 */

import {isAndroid} from './platform'

/**
 * Keyboards, Assistive Technologies, and element.click() all produce a
 * "virtual" click event. This is a method of inferring such clicks.
 */
export function isVirtualClick(event: MouseEvent | PointerEvent): boolean {
  // JAWS/NVDA with Firefox.
  if ((event as PointerEvent).pointerType === '' && event.isTrusted) {
    return true
  }

  // Android TalkBack's detail value varies depending on the event listener
  // providing the event so we have specific logic here instead. If pointerType
  // is defined, event is from a click listener. For events from mousedown
  // listener, detail === 0 is a sufficient check to detect TalkBack virtual
  // clicks.
  if (isAndroid() && (event as PointerEvent).pointerType) {
    return event.type === 'click' && event.buttons === 1
  }

  return event.detail === 0 && !(event as PointerEvent).pointerType
}
