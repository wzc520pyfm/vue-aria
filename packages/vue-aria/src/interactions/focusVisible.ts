/*
 * Port of `react-aria@3.53.1` `useFocusVisible`
 * (`packages/react-aria/src/interactions/useFocusVisible.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue.
 *
 * Public Vue contract is preserved: return
 * `{ isFocused, isFocusVisible, focusProps }` where element-level
 * `isFocusVisible` means the element is focused AND the global modality
 * allows a visible ring. Official global `FocusVisibleResult` is exported
 * as a type only and does not overwrite the hook return shape.
 */

import {
  onBeforeUnmount,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'
import {getEventTarget, getOwnerDocument, getOwnerWindow} from '../utils/dom'
import {isMac} from '../utils/platform'
import {isVirtualClick} from '../utils/isVirtualClick'
import {openSyntheticLink} from '../utils/openSyntheticLink'
import {ignoreFocusEvent} from './ignoreFocusEvent'
import type {PointerType} from './press'
import type {FocusEvents} from './useFocus'

export type {FocusEvents}

export type Modality = 'keyboard' | 'pointer' | 'virtual'
type HandlerEvent = PointerEvent | MouseEvent | KeyboardEvent | FocusEvent | null
type Handler = (modality: Modality, e: HandlerEvent) => void
export type FocusVisibleHandler = (isFocusVisible: boolean) => void

export interface FocusVisibleProps {
  /** Whether the element is a text input. */
  isTextInput?: boolean
  /** Whether the element will be auto focused. */
  autoFocus?: boolean
}

/**
 * Official global focus-visible result shape. Exported for type parity with
 * react-aria; the Vue public hook returns {@link UseFocusVisibleReturn}.
 */
export interface FocusVisibleResult {
  /** Whether keyboard focus is visible globally. */
  isFocusVisible: boolean
}

export interface UseFocusVisibleOptions extends FocusVisibleProps {
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
}

export interface FocusPropsEl {
  onFocus: (event: FocusEvent) => void
  onBlur: (event: FocusEvent) => void
}

/**
 * Public return value of {@link useFocusVisible}.
 * `focusProps` is a plain object (not a computed/ref) so script can use
 * `focusProps.onFocus` directly.
 */
export interface UseFocusVisibleReturn {
  isFocused: Ref<boolean>
  isFocusVisible: Ref<boolean>
  focusProps: FocusPropsEl
}

let currentModality: Modality | null = null
let currentPointerType: PointerType = 'keyboard'
export const changeHandlers = new Set<Handler>()
interface GlobalListenerData {
  focus: (options?: FocusOptions) => void
}
export let hasSetupGlobalListeners: Map<Window, GlobalListenerData> = new Map()
let hasEventBeforeFocus = false
let hasBlurredWindowRecently = false

// Only Tab or Esc keys will make focus visible on text input elements
const FOCUS_VISIBLE_INPUT_KEYS: Record<string, boolean> = {
  Tab: true,
  Escape: true,
}

function getActiveElement(doc: Document = document): Element | null {
  return doc.activeElement
}

function triggerChangeHandlers(modality: Modality, e: HandlerEvent) {
  for (const handler of changeHandlers) {
    handler(modality, e)
  }
}

/**
 * Helper function to determine if a KeyboardEvent is unmodified and could make
 * keyboard focus styles visible.
 */
function isValidKey(e: KeyboardEvent) {
  // Control and Shift keys trigger when navigating back to the tab with keyboard.
  return !(
    e.metaKey ||
    (!isMac() && e.altKey) ||
    e.ctrlKey ||
    e.key === 'Control' ||
    e.key === 'Shift' ||
    e.key === 'Meta'
  )
}

function handleKeyboardEvent(e: KeyboardEvent) {
  hasEventBeforeFocus = true
  if (!(openSyntheticLink as any).isOpening && isValidKey(e)) {
    currentModality = 'keyboard'
    currentPointerType = 'keyboard'
    triggerChangeHandlers('keyboard', e)
  }
}

function handlePointerEvent(e: PointerEvent | MouseEvent) {
  currentModality = 'pointer'
  currentPointerType = 'pointerType' in e ? ((e.pointerType as PointerType) || 'mouse') : 'mouse'
  if (e.type === 'mousedown' || e.type === 'pointerdown') {
    hasEventBeforeFocus = true
    triggerChangeHandlers('pointer', e)
  }
}

function handleClickEvent(e: MouseEvent) {
  if (!(openSyntheticLink as any).isOpening && isVirtualClick(e)) {
    hasEventBeforeFocus = true
    currentModality = 'virtual'
    currentPointerType = 'virtual'
  }
}

function handleFocusEvent(e: FocusEvent) {
  if (ignoreFocusEvent) {
    return
  }

  // Use the raw event target (may be Window / Document / Element). Our
  // Element-typed getEventTarget helper is not used here so window focus
  // still matches under jsdom's Window proxy.
  const target = e.target as EventTarget | null
  const ownerWindow = getOwnerWindow(target instanceof Element ? target : null)
  const ownerDocument = getOwnerDocument(target instanceof Element ? target : null)

  // When the window regains focus, the browser restores focus to the element
  // that was focused before. Re-arm hasBlurredWindowRecently when the window
  // itself is focused (Safari fires the pair twice).
  // Window is not a Node — also accept that shape so jsdom Window proxies match.
  if (target === ownerWindow || (target != null && !(target instanceof Node))) {
    hasBlurredWindowRecently = true
    return
  }

  // Firefox fires two extra focus events when the user first clicks into an
  // iframe: first on the window, then on the document.
  if (target === ownerDocument || !e.isTrusted) {
    return
  }

  // If a focus event occurs without a preceding keyboard or pointer event,
  // switch to virtual modality (e.g. iOS next/previous form buttons).
  if (!hasEventBeforeFocus && !hasBlurredWindowRecently) {
    currentModality = 'virtual'
    currentPointerType = 'virtual'
    triggerChangeHandlers('virtual', e)
  }

  hasEventBeforeFocus = false
  hasBlurredWindowRecently = false
}

function handleWindowBlur() {
  if (ignoreFocusEvent) {
    return
  }

  hasEventBeforeFocus = false
  hasBlurredWindowRecently = true
}

function handleInvalidEvent(e: Event) {
  const startingActiveElement = getActiveElement(getOwnerDocument(getEventTarget(e)))
  queueMicrotask(() => {
    if (getActiveElement(getOwnerDocument(getEventTarget(e))) !== startingActiveElement) {
      setInteractionModality('keyboard')
    }
  })
}

/**
 * Setup global event listeners to control when keyboard focus style should be
 * visible.
 */
function setupGlobalFocusEvents(element?: HTMLElement | null) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return
  }

  const windowObject = getOwnerWindow(element) as Window & typeof globalThis
  const documentObject = getOwnerDocument(element)

  if (hasSetupGlobalListeners.get(windowObject)) {
    return
  }

  // Programmatic focus() calls shouldn't affect the current input modality.
  // defineProperty (not assignment) so this works even if `focus` is currently
  // a getter-only accessor.
  const focus = windowObject.HTMLElement.prototype.focus
  Reflect.defineProperty(windowObject.HTMLElement.prototype, 'focus', {
    configurable: true,
    writable: true,
    value: function (this: HTMLElement, ...args: Parameters<HTMLElement['focus']>) {
      hasEventBeforeFocus = true
      return focus.apply(this, args)
    },
  })

  documentObject.addEventListener('keydown', handleKeyboardEvent, true)
  documentObject.addEventListener('keyup', handleKeyboardEvent, true)
  documentObject.addEventListener('click', handleClickEvent, true)

  documentObject.addEventListener('invalid', handleInvalidEvent, true)

  windowObject.addEventListener('focus', handleFocusEvent, true)
  windowObject.addEventListener('blur', handleWindowBlur, false)

  if (typeof PointerEvent !== 'undefined') {
    documentObject.addEventListener('pointerdown', handlePointerEvent, true)
    documentObject.addEventListener('pointermove', handlePointerEvent, true)
    documentObject.addEventListener('pointerup', handlePointerEvent, true)
  } else if (isTestEnv()) {
    documentObject.addEventListener('mousedown', handlePointerEvent, true)
    documentObject.addEventListener('mousemove', handlePointerEvent, true)
    documentObject.addEventListener('mouseup', handlePointerEvent, true)
  }

  windowObject.addEventListener(
    'beforeunload',
    () => {
      tearDownWindowFocusTracking(element)
    },
    {once: true},
  )

  hasSetupGlobalListeners.set(windowObject, {focus})
}

function isTestEnv(): boolean {
  const proc = (globalThis as {process?: {env?: {NODE_ENV?: string}}}).process
  return proc?.env?.NODE_ENV === 'test'
}

const tearDownWindowFocusTracking = (
  element?: HTMLElement | null,
  loadListener?: () => void,
) => {
  const windowObject = getOwnerWindow(element) as Window & typeof globalThis
  const documentObject = getOwnerDocument(element)
  if (loadListener) {
    documentObject.removeEventListener('DOMContentLoaded', loadListener)
  }
  if (!hasSetupGlobalListeners.has(windowObject)) {
    return
  }
  Reflect.defineProperty(windowObject.HTMLElement.prototype, 'focus', {
    configurable: true,
    writable: true,
    value: hasSetupGlobalListeners.get(windowObject)!.focus,
  })

  documentObject.removeEventListener('keydown', handleKeyboardEvent, true)
  documentObject.removeEventListener('keyup', handleKeyboardEvent, true)
  documentObject.removeEventListener('click', handleClickEvent, true)

  documentObject.removeEventListener('invalid', handleInvalidEvent, true)

  windowObject.removeEventListener('focus', handleFocusEvent, true)
  windowObject.removeEventListener('blur', handleWindowBlur, false)

  if (typeof PointerEvent !== 'undefined') {
    documentObject.removeEventListener('pointerdown', handlePointerEvent, true)
    documentObject.removeEventListener('pointermove', handlePointerEvent, true)
    documentObject.removeEventListener('pointerup', handlePointerEvent, true)
  } else if (isTestEnv()) {
    documentObject.removeEventListener('mousedown', handlePointerEvent, true)
    documentObject.removeEventListener('mousemove', handlePointerEvent, true)
    documentObject.removeEventListener('mouseup', handlePointerEvent, true)
  }

  hasSetupGlobalListeners.delete(windowObject)
}

/**
 * EXPERIMENTAL
 * Adds a window (i.e. iframe) to the list of windows that are being tracked
 * for focus visible.
 *
 * @returns A function to remove the event listeners and cleanup the state.
 */
export function addWindowFocusTracking(element?: HTMLElement | null): () => void {
  const documentObject = getOwnerDocument(element)
  let loadListener: (() => void) | undefined
  if (documentObject.readyState !== 'loading') {
    setupGlobalFocusEvents(element)
  } else {
    loadListener = () => {
      setupGlobalFocusEvents(element)
    }
    documentObject.addEventListener('DOMContentLoaded', loadListener)
  }

  return () => tearDownWindowFocusTracking(element, loadListener)
}

// Server-side rendering does not have the document object defined
if (typeof document !== 'undefined') {
  addWindowFocusTracking()
}

/**
 * If true, keyboard focus is visible.
 */
export function isFocusVisible(): boolean {
  return currentModality !== 'pointer'
}

export function getInteractionModality(): Modality | null {
  return currentModality
}

export function setInteractionModality(modality: Modality): void {
  currentModality = modality
  currentPointerType = modality === 'pointer' ? 'mouse' : modality
  triggerChangeHandlers(modality, null)
}

/** @private */
export function getPointerType(): PointerType {
  return currentPointerType
}

/**
 * Keeps state of the current modality. Source-module only (not a public
 * entry of this slice). Uses Vue-side SSR detection — no SSRProvider.
 */
export function useInteractionModality(): Ref<Modality | null> {
  setupGlobalFocusEvents()

  const modality = ref<Modality | null>(
    typeof window === 'undefined' ? null : currentModality,
  )

  const handler = () => {
    modality.value = currentModality
  }
  changeHandlers.add(handler)
  onBeforeUnmount(() => {
    changeHandlers.delete(handler)
  })

  return modality
}

const nonTextInputTypes = new Set([
  'checkbox',
  'radio',
  'range',
  'color',
  'file',
  'image',
  'button',
  'submit',
  'reset',
])

/**
 * If this is attached to text input component, return if the event is a focus
 * event (Tab/Escape keys pressed) so that focus visible style can be properly
 * set.
 */
function isKeyboardFocusEvent(isTextInput: boolean, modality: Modality, e: HandlerEvent) {
  const eventTarget = e ? (getEventTarget(e) as Element) : undefined
  const ownerDocument = getOwnerDocument(eventTarget)
  const ownerWindow = getOwnerWindow(eventTarget) as Window & typeof globalThis
  const IHTMLInputElement =
    typeof ownerWindow !== 'undefined' ? ownerWindow.HTMLInputElement : HTMLInputElement
  const IHTMLTextAreaElement =
    typeof ownerWindow !== 'undefined' ? ownerWindow.HTMLTextAreaElement : HTMLTextAreaElement
  const IHTMLElement = typeof ownerWindow !== 'undefined' ? ownerWindow.HTMLElement : HTMLElement
  const IKeyboardEvent =
    typeof ownerWindow !== 'undefined' ? ownerWindow.KeyboardEvent : KeyboardEvent

  const activeElement = getActiveElement(ownerDocument)
  isTextInput =
    isTextInput ||
    (activeElement instanceof IHTMLInputElement &&
      !nonTextInputTypes.has((activeElement as HTMLInputElement).type)) ||
    activeElement instanceof IHTMLTextAreaElement ||
    (activeElement instanceof IHTMLElement && (activeElement as HTMLElement).isContentEditable)
  return !(
    isTextInput &&
    modality === 'keyboard' &&
    e != null &&
    e instanceof IKeyboardEvent &&
    !FOCUS_VISIBLE_INPUT_KEYS[(e as KeyboardEvent).key]
  )
}

/**
 * Listens for trigger change and reports if focus is visible (i.e., modality
 * is not pointer). Source-module / test seam — not a public entry point.
 *
 * Vue adaptation: `deps` re-subscribes via `watch` (official uses `useEffect`
 * dependency array). Prefer reactive `opts` when possible.
 */
export function useFocusVisibleListener(
  fn: FocusVisibleHandler,
  deps: ReadonlyArray<unknown> = [],
  opts?: {
    enabled?: MaybeRefOrGetter<boolean | undefined>
    isTextInput?: MaybeRefOrGetter<boolean | undefined>
  },
): void {
  setupGlobalFocusEvents()

  const subscribe = () => {
    if (toValue(opts?.enabled) === false) {
      return () => {}
    }
    const handler = (modality: Modality, e: HandlerEvent) => {
      if (!isKeyboardFocusEvent(!!toValue(opts?.isTextInput), modality, e)) {
        return
      }
      fn(isFocusVisible())
    }
    changeHandlers.add(handler)
    return () => {
      changeHandlers.delete(handler)
    }
  }

  let cleanup = subscribe()
  watch(
    () => [
      toValue(opts?.enabled),
      toValue(opts?.isTextInput),
      // Unwrap refs / getters in deps so modality listeners re-subscribe when
      // focus state changes (official useEffect deps use the boolean).
      ...deps.map((d) => toValue(d as MaybeRefOrGetter<unknown>)),
    ],
    () => {
      cleanup()
      cleanup = subscribe()
    },
  )

  onBeforeUnmount(() => {
    cleanup()
  })
}

/**
 * Tracks focus and whether it was acquired via a non-pointer modality
 * (focus-visible). Preserves the Vue public contract:
 * `{ isFocused, isFocusVisible, focusProps }` with element-level visibility.
 */
export function useFocusVisible(options: UseFocusVisibleOptions = {}): UseFocusVisibleReturn {
  const isFocused = ref(false)
  const modalityVisible = ref(Boolean(options.autoFocus) || isFocusVisible())
  const isFocusVisibleState = ref(false)

  const updateElementVisible = () => {
    isFocusVisibleState.value = isFocused.value && modalityVisible.value
  }

  useFocusVisibleListener(
    (visible) => {
      modalityVisible.value = visible
      updateElementVisible()
    },
    [options.isTextInput],
    {isTextInput: () => options.isTextInput},
  )

  function onFocus(_event: FocusEvent) {
    if (toValue(options.isDisabled)) return
    isFocused.value = true
    modalityVisible.value = isFocusVisible()
    updateElementVisible()
  }

  function onBlur(_event: FocusEvent) {
    isFocused.value = false
    isFocusVisibleState.value = false
  }

  return {
    isFocused,
    isFocusVisible: isFocusVisibleState,
    focusProps: {
      onFocus,
      onBlur,
    },
  }
}
