/*
 * Port of `react-aria@3.53.1` `useClipboard`
 * (`packages/react-aria/src/dnd/useClipboard.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue:
 * - `isDisabled` accepts `MaybeRefOrGetter`; listeners re-subscribe when it changes
 * - `getItems` / `onCopy` / `onCut` / `onPaste` are re-read at event time
 *   (official uses `useEffectEvent`; `useEffect` depends only on `isDisabled`)
 * - `clipboardProps` are live focus handlers from public `useFocus` (plain object,
 *   not `ComputedRef`, not a setup-time snapshot)
 * - data-transfer helpers are an isolated subset of official `dnd/utils.ts`
 */

import {ref, toValue, watch, type MaybeRefOrGetter} from 'vue'
import {chain} from '../utils/chain'
import {useFocus} from '../interactions/useFocus'
import {readFromDataTransfer, writeToDataTransfer} from './dataTransfer'
import type {DragItem, DropItem} from './types'

export type {
  DirectoryDropItem,
  DragItem,
  DropItem,
  FileDropItem,
  TextDropItem,
} from './types'

export interface ClipboardProps {
  /** A function that returns the items to copy. */
  getItems?: (details: {action: 'cut' | 'copy'}) => DragItem[]
  /** Handler that is called when the user triggers a copy interaction. */
  onCopy?: () => void
  /** Handler that is called when the user triggers a cut interaction. */
  onCut?: () => void
  /** Handler that is called when the user triggers a paste interaction. */
  onPaste?: (items: DropItem[]) => void
  /** Whether the clipboard is disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
}

export interface ClipboardResult {
  /** Props for the element that will handle clipboard events. Plain object with live focus handlers. */
  clipboardProps: {
    onFocus?: (e: FocusEvent) => void
    onBlur?: (e: FocusEvent) => void
  }
}

const globalEvents = new Map<
  string,
  {listener: (e: Event) => void; handlers: Set<(e: Event) => void>}
>()

function addGlobalEventListener(event: string, fn: (e: Event) => void) {
  let eventData = globalEvents.get(event)
  if (!eventData) {
    let handlers = new Set<(e: Event) => void>()
    let listener = (e: Event) => {
      for (let handler of handlers) {
        handler(e)
      }
    }

    eventData = {listener, handlers}
    globalEvents.set(event, eventData)

    document.addEventListener(event, listener)
  }

  eventData.handlers.add(fn)
  return () => {
    eventData!.handlers.delete(fn)
    if (eventData!.handlers.size === 0) {
      document.removeEventListener(event, eventData!.listener)
      globalEvents.delete(event)
    }
  }
}

/**
 * Handles clipboard interactions for a focusable element. Supports items of multiple
 * data types, and integrates with the operating system native clipboard.
 */
export function useClipboard(options: ClipboardProps): ClipboardResult {
  let isFocusedRef = ref(false)
  let {focusProps} = useFocus({
    onFocusChange: (isFocused) => {
      isFocusedRef.value = isFocused
    },
  })

  // Re-read options at event time (official `useEffectEvent`).
  let onBeforeCopy = (e: Event) => {
    // Enable the "Copy" menu item in Safari if this element is focused and copying is supported.
    if (isFocusedRef.value && options.getItems) {
      e.preventDefault()
    }
  }

  let onCopy = (e: Event) => {
    if (!isFocusedRef.value || !options.getItems) {
      return
    }

    e.preventDefault()
    let clipboardEvent = e as ClipboardEvent
    if (clipboardEvent.clipboardData) {
      writeToDataTransfer(clipboardEvent.clipboardData, options.getItems({action: 'copy'}))
      options.onCopy?.()
    }
  }

  let onBeforeCut = (e: Event) => {
    if (isFocusedRef.value && options.onCut && options.getItems) {
      e.preventDefault()
    }
  }

  let onCut = (e: Event) => {
    if (!isFocusedRef.value || !options.onCut || !options.getItems) {
      return
    }

    e.preventDefault()
    let clipboardEvent = e as ClipboardEvent
    if (clipboardEvent.clipboardData) {
      writeToDataTransfer(clipboardEvent.clipboardData, options.getItems({action: 'cut'}))
      options.onCut()
    }
  }

  let onBeforePaste = (e: Event) => {
    // Unfortunately, e.clipboardData.types is not available in this event so we always
    // have to enable the Paste menu item even if the type of data is unsupported.
    if (isFocusedRef.value && options.onPaste) {
      e.preventDefault()
    }
  }

  let onPaste = (e: Event) => {
    if (!isFocusedRef.value || !options.onPaste) {
      return
    }

    e.preventDefault()
    let clipboardEvent = e as ClipboardEvent
    if (clipboardEvent.clipboardData) {
      let items = readFromDataTransfer(clipboardEvent.clipboardData)
      options.onPaste(items)
    }
  }

  // Official `useEffect` depends only on `isDisabled`.
  watch(
    () => Boolean(toValue(options.isDisabled)),
    (isDisabled, _prev, onCleanup) => {
      if (isDisabled) {
        return
      }
      onCleanup(
        chain(
          addGlobalEventListener('beforecopy', onBeforeCopy),
          addGlobalEventListener('copy', onCopy),
          addGlobalEventListener('beforecut', onBeforeCut),
          addGlobalEventListener('cut', onCut),
          addGlobalEventListener('beforepaste', onBeforePaste),
          addGlobalEventListener('paste', onPaste),
        ),
      )
    },
    {immediate: true},
  )

  return {
    clipboardProps: focusProps,
  }
}
