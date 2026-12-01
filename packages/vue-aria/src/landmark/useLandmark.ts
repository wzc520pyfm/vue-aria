/*
 * Port of `react-aria@3.53.1` `useLandmark`
 * (`packages/react-aria/src/landmark/useLandmark.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc,
 * pin blob 78384235c0d06cebe1513396e27f40072a92d3ef),
 * adapted for Vue:
 * - document singleton uses Symbol.for('vue-aria.landmark-manager')
 *   (does not occupy react-aria-landmark-manager)
 * - manager-change event is vue-aria.landmark-manager-change
 * - user-visible wrap event name remains react-aria-landmark-navigation
 * - landmarkProps are plain objects with live getters
 * - Vue Ref replaces RefObject; subscription replaces use-sync-external-store
 * - UNSTABLE_createLandmarkController is source-module-internal only
 */

import {
  onScopeDispose,
  ref,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
  type ShallowRef,
} from 'vue'
import {getEventTarget} from '../utils/dom'

export type AriaLandmarkRole =
  | 'main'
  | 'region'
  | 'search'
  | 'navigation'
  | 'form'
  | 'banner'
  | 'contentinfo'
  | 'complementary'

export interface AriaLandmarkProps {
  role: MaybeRefOrGetter<AriaLandmarkRole>
  focus?: (direction: 'forward' | 'backward') => void
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
}

export interface LandmarkAria {
  /** Props for the landmark element. Plain object with live getters. */
  landmarkProps: {
    role: AriaLandmarkRole
    tabIndex?: number
    'aria-label'?: string
    'aria-labelledby'?: string
  }
}

// Increment this version number whenever the
// LandmarkManagerApi or Landmark interfaces change.
const LANDMARK_API_VERSION = 1

// Minimal API for LandmarkManager that must continue to work between versions.
interface LandmarkManagerApi {
  version: number
  createLandmarkController(): LandmarkController
  registerLandmark(landmark: Landmark): () => void
}

interface Landmark {
  ref: Ref<FocusableElement | null>
  role: AriaLandmarkRole
  label?: string
  lastFocused?: FocusableElement
  focus: (direction: 'forward' | 'backward') => void
  blur: () => void
}

type FocusableElement = HTMLElement

export interface LandmarkControllerOptions {
  /**
   * The element from which to start navigating.
   *
   * @default document.activeElement
   */
  from?: FocusableElement
}

/** A LandmarkController allows programmatic navigation of landmarks. */
export interface LandmarkController {
  /** Moves focus to the next landmark. */
  focusNext(opts?: LandmarkControllerOptions): boolean
  /** Moves focus to the previous landmark. */
  focusPrevious(opts?: LandmarkControllerOptions): boolean
  /** Moves focus to the main landmark. */
  focusMain(): boolean
  /** Moves focus either forward or backward in the landmark sequence. */
  navigate(direction: 'forward' | 'backward', opts?: LandmarkControllerOptions): boolean
  /**
   * Disposes the landmark controller. When no landmarks are registered, and no
   * controllers are active, the landmark keyboard listeners are removed from the page.
   */
  dispose(): void
}

/** Vue document slot — must not reuse `react-aria-landmark-manager`. */
const landmarkSymbol = Symbol.for('vue-aria.landmark-manager')
const MANAGER_CHANGE_EVENT = 'vue-aria.landmark-manager-change'
/** User-visible wrap event — keep the official name. */
const LANDMARK_NAVIGATION_EVENT = 'react-aria-landmark-navigation'

function nodeContains(
  node: Node | Element | null | undefined,
  otherNode: Node | Element | null | undefined,
): boolean {
  return !!(otherNode && node && node.contains(otherNode))
}

function isProd(): boolean {
  return (globalThis as any)?.process?.env?.NODE_ENV === 'production'
}

function subscribe(fn: () => void) {
  document.addEventListener(MANAGER_CHANGE_EVENT, fn)
  return () => document.removeEventListener(MANAGER_CHANGE_EVENT, fn)
}

function getDocumentSlot(): LandmarkManagerApi | undefined {
  return (document as any)[landmarkSymbol] as LandmarkManagerApi | undefined
}

function setDocumentSlot(value: LandmarkManagerApi | undefined) {
  ;(document as any)[landmarkSymbol] = value
}

function getLandmarkManager(): LandmarkManagerApi | null {
  if (typeof document === 'undefined') {
    return null
  }

  // Reuse an existing instance if it has the same or greater version.
  let instance = getDocumentSlot()
  if (instance && instance.version >= LANDMARK_API_VERSION) {
    return instance
  }

  // Otherwise, create a new instance and dispatch an event so anything using the existing
  // instance updates and re-registers their landmarks with the new one.
  setDocumentSlot(new LandmarkManager())
  document.dispatchEvent(new CustomEvent(MANAGER_CHANGE_EVENT))
  return getDocumentSlot()!
}

/**
 * Subscribes a Vue component to the current landmark manager instance.
 * Replaces official `useSyncExternalStore` / `use-sync-external-store`.
 */
function useLandmarkManager(): ShallowRef<LandmarkManagerApi | null> {
  const manager = shallowRef<LandmarkManagerApi | null>(getLandmarkManager())
  if (typeof document !== 'undefined') {
    const unsubscribe = subscribe(() => {
      manager.value = getLandmarkManager()
    })
    onScopeDispose(unsubscribe)
  }
  return manager
}

class LandmarkManager implements LandmarkManagerApi {
  private landmarks: Array<Landmark> = []
  private isListening = false
  private refCount = 0
  public version = LANDMARK_API_VERSION

  constructor() {
    this.f6Handler = this.f6Handler.bind(this)
    this.focusinHandler = this.focusinHandler.bind(this)
    this.focusoutHandler = this.focusoutHandler.bind(this)
  }

  private setupIfNeeded() {
    if (this.isListening) {
      return
    }
    document.addEventListener('keydown', this.f6Handler, {capture: true})
    document.addEventListener('focusin', this.focusinHandler, {capture: true})
    document.addEventListener('focusout', this.focusoutHandler, {capture: true})
    this.isListening = true
  }

  private teardownIfNeeded() {
    if (!this.isListening || this.landmarks.length > 0 || this.refCount > 0) {
      return
    }
    document.removeEventListener('keydown', this.f6Handler, {capture: true})
    document.removeEventListener('focusin', this.focusinHandler, {capture: true})
    document.removeEventListener('focusout', this.focusoutHandler, {capture: true})
    this.isListening = false
  }

  private focusLandmark(landmark: FocusableElement, direction: 'forward' | 'backward') {
    this.landmarks.find((l) => l.ref.value === landmark)?.focus?.(direction)
  }

  /**
   * Return set of landmarks with a specific role.
   */
  private getLandmarksByRole(role: AriaLandmarkRole) {
    return new Set(this.landmarks.filter((l) => l.role === role))
  }

  /**
   * Return first landmark with a specific role.
   */
  private getLandmarkByRole(role: AriaLandmarkRole) {
    return this.landmarks.find((l) => l.role === role)
  }

  private addLandmark(newLandmark: Landmark) {
    this.setupIfNeeded()
    if (
      this.landmarks.find((landmark) => landmark.ref === newLandmark.ref) ||
      !newLandmark.ref.value
    ) {
      return
    }

    if (this.landmarks.filter((landmark) => landmark.role === 'main').length > 1 && !isProd()) {
      console.error('Page can contain no more than one landmark with the role "main".')
    }

    if (this.landmarks.length === 0) {
      this.landmarks = [newLandmark]
      this.checkLabels(newLandmark.role)
      return
    }

    // Binary search to insert new landmark based on position in document relative to existing landmarks.
    // https://developer.mozilla.org/en-US/docs/Web/API/Node/compareDocumentPosition
    let start = 0
    let end = this.landmarks.length - 1
    while (start <= end) {
      let mid = Math.floor((start + end) / 2)
      let comparedPosition = newLandmark.ref.value!.compareDocumentPosition(
        this.landmarks[mid].ref.value as Node,
      )
      let isNewAfterExisting = Boolean(
        comparedPosition & Node.DOCUMENT_POSITION_PRECEDING ||
          comparedPosition & Node.DOCUMENT_POSITION_CONTAINS,
      )

      if (isNewAfterExisting) {
        start = mid + 1
      } else {
        end = mid - 1
      }
    }

    this.landmarks.splice(start, 0, newLandmark)
    this.checkLabels(newLandmark.role)
  }

  private updateLandmark(landmark: Pick<Landmark, 'ref'> & Partial<Landmark>) {
    let index = this.landmarks.findIndex((l) => l.ref === landmark.ref)
    if (index >= 0) {
      this.landmarks[index] = {...this.landmarks[index], ...landmark}
      this.checkLabels(this.landmarks[index].role)
    }
  }

  private removeLandmark(ref: Ref<Element | null>) {
    this.landmarks = this.landmarks.filter((landmark) => landmark.ref !== ref)
    this.teardownIfNeeded()
  }

  /**
   * Warn if there are 2+ landmarks with the same role but no label.
   * Labels for landmarks with the same role must also be unique.
   *
   * See https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/.
   */
  private checkLabels(role: AriaLandmarkRole) {
    let landmarksWithRole = this.getLandmarksByRole(role)
    if (landmarksWithRole.size > 1) {
      let duplicatesWithoutLabel = [...landmarksWithRole].filter((landmark) => !landmark.label)
      if (duplicatesWithoutLabel.length > 0 && !isProd()) {
        console.warn(
          `Page contains more than one landmark with the '${role}' role. If two or more landmarks on a page share the same role, all must be labeled with an aria-label or aria-labelledby attribute: `,
          duplicatesWithoutLabel.map((landmark) => landmark.ref.value),
        )
      } else if (!isProd()) {
        let labels = [...landmarksWithRole].map((landmark) => landmark.label)
        let duplicateLabels = labels.filter((item, index) => labels.indexOf(item) !== index)

        duplicateLabels.forEach((label) => {
          console.warn(
            `Page contains more than one landmark with the '${role}' role and '${label}' label. If two or more landmarks on a page share the same role, they must have unique labels: `,
            [...landmarksWithRole]
              .filter((landmark) => landmark.label === label)
              .map((landmark) => landmark.ref.value),
          )
        })
      }
    }
  }

  /**
   * Get the landmark that is the closest parent in the DOM.
   * Returns undefined if no parent is a landmark.
   */
  private closestLandmark(element: FocusableElement) {
    let landmarkMap = new Map(this.landmarks.map((l) => [l.ref.value, l]))
    let currentElement: Element | null = element
    while (
      currentElement &&
      !landmarkMap.has(currentElement as FocusableElement) &&
      currentElement !== document.body &&
      currentElement.parentElement
    ) {
      currentElement = currentElement.parentElement
    }
    return landmarkMap.get(currentElement as FocusableElement)
  }

  /**
   * Gets the next landmark, in DOM focus order, or previous if backwards is specified.
   * If last landmark, next should be the first landmark.
   * If not inside a landmark, will return first landmark.
   * Returns undefined if there are no landmarks.
   */
  private getNextLandmark(element: FocusableElement, {backward}: {backward?: boolean}) {
    let currentLandmark = this.closestLandmark(element)
    let nextLandmarkIndex = backward ? this.landmarks.length - 1 : 0
    if (currentLandmark) {
      nextLandmarkIndex = this.landmarks.indexOf(currentLandmark) + (backward ? -1 : 1)
    }

    let wrapIfNeeded = () => {
      // When we reach the end of the landmark sequence, fire a custom event that can be listened for by applications.
      // If this event is canceled, we return immediately. This can be used to implement landmark navigation across iframes.
      if (nextLandmarkIndex < 0) {
        if (
          !element.dispatchEvent(
            new CustomEvent(LANDMARK_NAVIGATION_EVENT, {
              detail: {direction: 'backward'},
              bubbles: true,
              cancelable: true,
            }),
          )
        ) {
          return true
        }

        nextLandmarkIndex = this.landmarks.length - 1
      } else if (nextLandmarkIndex >= this.landmarks.length) {
        if (
          !element.dispatchEvent(
            new CustomEvent(LANDMARK_NAVIGATION_EVENT, {
              detail: {direction: 'forward'},
              bubbles: true,
              cancelable: true,
            }),
          )
        ) {
          return true
        }

        nextLandmarkIndex = 0
      }

      if (nextLandmarkIndex < 0 || nextLandmarkIndex >= this.landmarks.length) {
        return true
      }

      return false
    }

    if (wrapIfNeeded()) {
      return undefined
    }

    // Skip over hidden landmarks.
    let i = nextLandmarkIndex
    while (this.landmarks[nextLandmarkIndex].ref.value?.closest('[aria-hidden=true]')) {
      nextLandmarkIndex += backward ? -1 : 1
      if (wrapIfNeeded()) {
        return undefined
      }

      if (nextLandmarkIndex === i) {
        break
      }
    }

    return this.landmarks[nextLandmarkIndex]
  }

  /**
   * Look at next landmark. If an element was previously focused inside, restore focus there.
   * If not, focus the landmark itself.
   * If no landmarks at all, or none with focusable elements, don't move focus.
   */
  private f6Handler(e: KeyboardEvent) {
    if (e.key === 'F6') {
      // If alt key pressed, focus main landmark, otherwise navigate forward or backward based on shift key.
      let handled = e.altKey
        ? this.focusMain()
        : this.navigate(getEventTarget(e) as FocusableElement, e.shiftKey)
      if (handled) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
  }

  private focusMain() {
    let main = this.getLandmarkByRole('main')
    if (main && main.ref.value && main.ref.value.isConnected) {
      this.focusLandmark(main.ref.value, 'forward')
      return true
    }

    return false
  }

  private navigate(from: FocusableElement, backward: boolean) {
    let nextLandmark = this.getNextLandmark(from, {
      backward,
    })

    if (!nextLandmark) {
      return false
    }

    // If something was previously focused in the next landmark, then return focus to it
    if (nextLandmark.lastFocused) {
      let lastFocused = nextLandmark.lastFocused
      if (nodeContains(document.body, lastFocused)) {
        lastFocused.focus()
        return true
      }
    }

    // Otherwise, focus the landmark itself
    if (nextLandmark.ref.value && nextLandmark.ref.value.isConnected) {
      this.focusLandmark(nextLandmark.ref.value, backward ? 'backward' : 'forward')
      return true
    }

    return false
  }

  /**
   * Sets lastFocused for a landmark, if focus is moved within that landmark.
   * Lets the last focused landmark know it was blurred if something else is focused.
   */
  private focusinHandler(e: FocusEvent) {
    let target = getEventTarget(e) as FocusableElement
    let currentLandmark = this.closestLandmark(target)
    if (currentLandmark && currentLandmark.ref.value !== target) {
      this.updateLandmark({
        ref: currentLandmark.ref,
        lastFocused: target,
      })
    }
    let previousFocusedElement = e.relatedTarget as FocusableElement
    if (previousFocusedElement) {
      let closestPreviousLandmark = this.closestLandmark(previousFocusedElement)
      if (
        closestPreviousLandmark &&
        closestPreviousLandmark.ref.value === previousFocusedElement
      ) {
        closestPreviousLandmark.blur()
      }
    }
  }

  /**
   * Track if the focus is lost to the body. If it is, do cleanup on the landmark that last had
   * focus.
   */
  private focusoutHandler(e: FocusEvent) {
    let previousFocusedElement = getEventTarget(e) as FocusableElement
    let nextFocusedElement = e.relatedTarget
    // the === document seems to be a jest thing for focus to go there on generic blur event such as landmark.blur();
    // browsers appear to send focus instead to document.body and the relatedTarget is null when that happens
    if (!nextFocusedElement || nextFocusedElement === (document as any)) {
      let closestPreviousLandmark = this.closestLandmark(previousFocusedElement)
      if (
        closestPreviousLandmark &&
        closestPreviousLandmark.ref.value === previousFocusedElement
      ) {
        closestPreviousLandmark.blur()
      }
    }
  }

  public createLandmarkController(): LandmarkController {
    let instance: LandmarkManager | null = this
    instance.refCount++
    instance.setupIfNeeded()
    return {
      navigate(direction, opts) {
        let element = opts?.from || (document!.activeElement as FocusableElement)
        return instance!.navigate(element, direction === 'backward')
      },
      focusNext(opts) {
        let element = opts?.from || (document!.activeElement as FocusableElement)
        return instance!.navigate(element, false)
      },
      focusPrevious(opts) {
        let element = opts?.from || (document!.activeElement as FocusableElement)
        return instance!.navigate(element, true)
      },
      focusMain() {
        return instance!.focusMain()
      },
      dispose() {
        if (instance) {
          instance.refCount--
          instance.teardownIfNeeded()
          instance = null
        }
      },
    }
  }

  public registerLandmark(landmark: Landmark): () => void {
    if (this.landmarks.find((l) => l.ref === landmark.ref)) {
      this.updateLandmark(landmark)
    } else {
      this.addLandmark(landmark)
    }

    return () => this.removeLandmark(landmark.ref)
  }
}

/** Creates a LandmarkController, which allows programmatic navigation of landmarks. */
export function UNSTABLE_createLandmarkController(): LandmarkController {
  // Get the current landmark manager and create a controller using it.
  let instance: LandmarkManagerApi | null = getLandmarkManager()
  let controller = instance?.createLandmarkController()

  let unsubscribe = subscribe(() => {
    // If the landmark manager changes, dispose the old
    // controller and create a new one.
    controller?.dispose()
    instance = getLandmarkManager()
    controller = instance?.createLandmarkController()
  })

  // Return a wrapper that proxies requests to the current controller instance.
  return {
    navigate(direction, opts) {
      return controller!.navigate(direction, opts)
    },
    focusNext(opts) {
      return controller!.focusNext(opts)
    },
    focusPrevious(opts) {
      return controller!.focusPrevious(opts)
    },
    focusMain() {
      return controller!.focusMain()
    },
    dispose() {
      controller?.dispose()
      unsubscribe()
      controller = undefined
      instance = null
    },
  }
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Provides landmark navigation in an application. Call this with a role and label to register a
 * landmark navigable with F6.
 *
 * @param props - Props for the landmark.
 * @param landmarkRef - Ref to the landmark.
 */
export function useLandmark(
  props: AriaLandmarkProps,
  landmarkRef: Ref<FocusableElement | null>,
): LandmarkAria {
  const manager = useLandmarkManager()
  const isLandmarkFocused = ref(false)

  const roleOf = () => toValue(props.role)
  const ariaLabelOf = () => toValue(props['aria-label'])
  const ariaLabelledbyOf = () => toValue(props['aria-labelledby'])
  const labelOf = () => ariaLabelOf() || ariaLabelledbyOf()

  const defaultFocus = () => {
    isLandmarkFocused.value = true
  }

  const blur = () => {
    isLandmarkFocused.value = false
  }

  watch(
    () =>
      [
        manager.value,
        landmarkRef.value,
        roleOf(),
        labelOf(),
        props.focus,
      ] as const,
    ([mgr, el], _prev, onCleanup) => {
      if (!mgr || !el) return
      const unregister = mgr.registerLandmark({
        ref: landmarkRef,
        label: labelOf(),
        role: roleOf(),
        focus: props.focus || defaultFocus,
        blur,
      })
      onCleanup(() => unregister())
    },
    {immediate: true, flush: 'post'},
  )

  // Official focuses in useEffect (after paint) so tabIndex=-1 is already applied.
  watch(
    isLandmarkFocused,
    (focused) => {
      if (focused) {
        landmarkRef.value?.focus()
      }
    },
    {flush: 'post'},
  )

  const landmarkProps = {} as LandmarkAria['landmarkProps']
  defineLive(landmarkProps, 'role', () => roleOf())
  defineLive(landmarkProps, 'tabIndex', () => (isLandmarkFocused.value ? -1 : undefined))
  defineLive(landmarkProps, 'aria-label', () => ariaLabelOf())
  defineLive(landmarkProps, 'aria-labelledby', () => ariaLabelledbyOf())

  return {landmarkProps}
}
