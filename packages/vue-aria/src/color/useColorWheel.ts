/*
 * Port of `react-aria@3.53.1` `useColorWheel`
 * (`packages/react-aria/src/color/useColorWheel.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Uses internal `useMove` for pointer/keyboard. Returned
 * *Props are plain objects with live getters.
 */

import type {ColorWheelProps, ColorWheelState} from 'vue-stately/useColorWheelState'
import {toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import {useFormReset} from '../utils/useFormReset'
import {useGlobalListeners} from '../utils/useGlobalListeners'
import {useKeyboard} from '../interactions/useKeyboard'
import {useLabels} from '../label/useLabel'
import {useLocale} from '../i18n/I18nProvider'
import {useMove} from '../interactions/useMove'
import {useVisuallyHidden} from '../visually-hidden/VisuallyHidden'
import {getEventTarget} from '../utils/dom'
import {mergeProps} from '../utils/mergeProps'
import {useId} from '../utils/useId'

export interface AriaColorWheelProps extends ColorWheelProps {
  name?: MaybeRefOrGetter<string | undefined>
  form?: MaybeRefOrGetter<string | undefined>
  id?: MaybeRefOrGetter<string | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
  'aria-errormessage'?: MaybeRefOrGetter<string | undefined>
}

export interface AriaColorWheelOptions extends AriaColorWheelProps {
  /** The outer radius of the color wheel. */
  outerRadius: MaybeRefOrGetter<number>
  /** The inner radius of the color wheel. */
  innerRadius: MaybeRefOrGetter<number>
}

export interface ColorWheelAria {
  /** Props for the track element. */
  trackProps: Record<string, any>
  /** Props for the thumb element. */
  thumbProps: Record<string, any>
  /** Props for the visually hidden range input element. */
  inputProps: Record<string, any>
}

function focusWithoutScrolling(element: HTMLElement) {
  element.focus({preventScroll: true})
}

/** Creates an SVG path string for a circle. */
function circlePath(cx: number, cy: number, r: number) {
  return `M ${cx}, ${cy} m ${-r}, 0 a ${r}, ${r}, 0, 1, 0, ${r * 2}, 0 a ${r}, ${r}, 0, 1, 0 ${-r * 2}, 0`
}

/**
 * Provides the behavior and accessibility implementation for a color wheel component.
 * Color wheels allow users to adjust the hue of an HSL or HSB color value on a circular track.
 */
export function useColorWheel(
  props: AriaColorWheelOptions,
  state: ColorWheelState,
  inputRef: Ref<HTMLInputElement | null>,
): ColorWheelAria {
  const isDisabled = () => Boolean(toValue(props.isDisabled))
  const outerRadius = () => toValue(props.outerRadius)
  const innerRadius = () => toValue(props.innerRadius)
  const thumbRadius = () => (innerRadius() + outerRadius()) / 2

  const {addGlobalListener, removeGlobalListener} = useGlobalListeners()
  const locale = useLocale()

  const focusInput = () => {
    if (inputRef.value) {
      focusWithoutScrolling(inputRef.value)
    }
  }

  useFormReset(inputRef, () => state.defaultValue, (value) => state.setValue(value as any))

  let currentPosition: {x: number; y: number} | null = null

  const {keyboardProps} = useKeyboard({
    shortcuts: {
      PageUp: () => {
        state.setDragging(true)
        state.increment(state.pageStep)
        state.setDragging(false)
      },
      PageDown: () => {
        state.setDragging(true)
        state.decrement(state.pageStep)
        state.setDragging(false)
      },
    },
    allowRepeats: true,
  })

  const moveHandler = {
    onMoveStart() {
      currentPosition = null
      state.setDragging(true)
    },
    onMove({
      deltaX,
      deltaY,
      pointerType,
      shiftKey,
    }: {
      deltaX?: number
      deltaY?: number
      pointerType: string
      shiftKey: boolean
    }) {
      const dx = deltaX ?? 0
      const dy = deltaY ?? 0
      if (currentPosition == null) {
        currentPosition = state.getThumbPosition(thumbRadius())
      }
      currentPosition.x += dx
      currentPosition.y += dy
      if (pointerType === 'keyboard') {
        if (dx > 0 || dy < 0) {
          state.increment(shiftKey ? state.pageStep : state.step)
        } else if (dx < 0 || dy > 0) {
          state.decrement(shiftKey ? state.pageStep : state.step)
        }
      } else {
        state.setHueFromPoint(currentPosition.x, currentPosition.y, thumbRadius())
      }
    },
    onMoveEnd() {
      isOnTrack = false
      state.setDragging(false)
      focusInput()
    },
  }
  const {moveProps: movePropsThumb} = useMove(moveHandler)

  let currentPointer: number | null | undefined = undefined
  let isOnTrack = false
  const {moveProps: movePropsContainer} = useMove({
    onMoveStart() {
      if (isOnTrack) moveHandler.onMoveStart()
    },
    onMove(e) {
      if (isOnTrack) moveHandler.onMove(e)
    },
    onMoveEnd() {
      if (isOnTrack) moveHandler.onMoveEnd()
    },
  })

  const onThumbUp = (e: any) => {
    const id = e.pointerId ?? e.changedTouches?.[0]?.identifier
    if (id === currentPointer) {
      focusInput()
      state.setDragging(false)
      currentPointer = undefined
      isOnTrack = false
      if (typeof PointerEvent !== 'undefined') {
        removeGlobalListener(window, 'pointerup', onThumbUp, false)
      } else {
        removeGlobalListener(window, 'mouseup', onThumbUp, false)
        removeGlobalListener(window, 'touchend', onThumbUp, false)
      }
    }
  }

  const onThumbDown = (id: number | null | undefined) => {
    if (!state.isDragging) {
      currentPointer = id
      focusInput()
      state.setDragging(true)
      if (typeof PointerEvent !== 'undefined') {
        addGlobalListener(window, 'pointerup', onThumbUp, false)
      } else {
        addGlobalListener(window, 'mouseup', onThumbUp, false)
        addGlobalListener(window, 'touchend', onThumbUp, false)
      }
    }
  }

  const onTrackUp = (e: any) => {
    const id = e.pointerId ?? e.changedTouches?.[0]?.identifier
    if (isOnTrack && id === currentPointer) {
      isOnTrack = false
      currentPointer = undefined
      state.setDragging(false)
      focusInput()
      if (typeof PointerEvent !== 'undefined') {
        removeGlobalListener(window, 'pointerup', onTrackUp, false)
      } else {
        removeGlobalListener(window, 'mouseup', onTrackUp, false)
        removeGlobalListener(window, 'touchend', onTrackUp, false)
      }
    }
  }

  const onTrackDown = (
    track: Element,
    id: number | null | undefined,
    pageX: number,
    pageY: number,
  ) => {
    const rect = track.getBoundingClientRect()
    const x = pageX - rect.x - rect.width / 2
    const y = pageY - rect.y - rect.height / 2
    const radius = Math.sqrt(x * x + y * y)
    if (
      innerRadius() < radius &&
      radius < outerRadius() &&
      !state.isDragging &&
      currentPointer === undefined
    ) {
      isOnTrack = true
      currentPointer = id
      state.setHueFromPoint(x, y, radius)
      focusInput()
      state.setDragging(true)
      if (typeof PointerEvent !== 'undefined') {
        addGlobalListener(window, 'pointerup', onTrackUp, false)
      } else {
        addGlobalListener(window, 'mouseup', onTrackUp, false)
        addGlobalListener(window, 'touchend', onTrackUp, false)
      }
    }
  }

  const onTrackPointerDown = (e: PointerEvent) => {
    if (isDisabled()) return
    if (e.pointerType === 'mouse' && (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey)) return
    onTrackDown(e.currentTarget as Element, e.pointerId, e.clientX, e.clientY)
  }
  const onTrackMouseDown = (e: MouseEvent) => {
    if (isDisabled()) return
    if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey) return
    onTrackDown(e.currentTarget as Element, undefined, e.clientX, e.clientY)
  }
  const onTrackTouchStart = (e: TouchEvent) => {
    if (isDisabled()) return
    onTrackDown(
      e.currentTarget as Element,
      e.changedTouches[0].identifier,
      e.changedTouches[0].clientX,
      e.changedTouches[0].clientY,
    )
  }

  const onThumbPointerDown = (e: PointerEvent) => {
    if (isDisabled()) return
    if (e.pointerType === 'mouse' && (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey)) return
    onThumbDown(e.pointerId)
  }
  const onThumbMouseDown = (e: MouseEvent) => {
    if (isDisabled()) return
    if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey) return
    onThumbDown(undefined)
  }
  const onThumbTouchStart = (e: TouchEvent) => {
    if (isDisabled()) return
    onThumbDown(e.changedTouches[0].identifier)
  }

  const trackPointerProps =
    typeof PointerEvent !== 'undefined'
      ? {onPointerdown: onTrackPointerDown, onPointerDown: onTrackPointerDown}
      : {
          onMousedown: onTrackMouseDown,
          onMouseDown: onTrackMouseDown,
          onTouchstart: onTrackTouchStart,
          onTouchStart: onTrackTouchStart,
        }

  const thumbPointerProps =
    typeof PointerEvent !== 'undefined'
      ? {onPointerdown: onThumbPointerDown, onPointerDown: onThumbPointerDown}
      : {
          onMousedown: onThumbMouseDown,
          onMouseDown: onThumbMouseDown,
          onTouchstart: onThumbTouchStart,
          onTouchStart: onThumbTouchStart,
        }

  const gatedMoveContainer = Object.fromEntries(
    Object.entries(movePropsContainer).map(([key, handler]) => [
      key,
      typeof handler === 'function'
        ? (...args: any[]) => {
            if (isDisabled()) return
            return (handler as any)(...args)
          }
        : handler,
    ]),
  )
  const gatedMoveThumb = Object.fromEntries(
    Object.entries(movePropsThumb).map(([key, handler]) => [
      key,
      typeof handler === 'function'
        ? (...args: any[]) => {
            if (isDisabled()) return
            return (handler as any)(...args)
          }
        : handler,
    ]),
  )
  const gatedKeyboard = Object.fromEntries(
    Object.entries(keyboardProps).map(([key, handler]) => [
      key,
      typeof handler === 'function'
        ? (...args: any[]) => {
            if (isDisabled()) return
            return (handler as any)(...args)
          }
        : handler,
    ]),
  )

  const forcedColorAdjustNoneStyle = {forcedColorAdjust: 'none'} as const

  const {visuallyHiddenProps} = useVisuallyHidden({
    style: {
      opacity: '0.0001',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
    },
  })

  const generatedId = useId()
  const resolvedAriaLabel = () => {
    const ariaLabel = toValue(props['aria-label'])
    if (ariaLabel != null || toValue(props['aria-labelledby']) != null) {
      return ariaLabel
    }
    return state.value.getChannelName('hue', locale.locale)
  }

  const inputLabelling = () =>
    useLabels({
      id: toValue(props.id) ?? generatedId.value,
      'aria-label': resolvedAriaLabel(),
      'aria-labelledby': toValue(props['aria-labelledby']),
    })

  const trackProps = mergeProps(trackPointerProps, gatedMoveContainer, {
    get style() {
      const outer = outerRadius()
      const inner = innerRadius()
      return {
        position: 'relative',
        touchAction: 'none',
        width: outer * 2,
        height: outer * 2,
        background: `
          conic-gradient(
            from 90deg,
            hsl(0, 100%, 50%),
            hsl(30, 100%, 50%),
            hsl(60, 100%, 50%),
            hsl(90, 100%, 50%),
            hsl(120, 100%, 50%),
            hsl(150, 100%, 50%),
            hsl(180, 100%, 50%),
            hsl(210, 100%, 50%),
            hsl(240, 100%, 50%),
            hsl(270, 100%, 50%),
            hsl(300, 100%, 50%),
            hsl(330, 100%, 50%),
            hsl(360, 100%, 50%)
          )
        `,
        clipPath: `path(evenodd, "${circlePath(outer, outer, outer)} ${circlePath(outer, outer, inner)}")`,
        ...forcedColorAdjustNoneStyle,
      }
    },
  })

  const thumbProps = mergeProps(thumbPointerProps, gatedKeyboard, gatedMoveThumb, {
    get style() {
      const {x, y} = state.getThumbPosition(thumbRadius())
      const outer = outerRadius()
      return {
        position: 'absolute',
        left: (outer + x).toFixed(3) + 'px',
        top: (outer + y).toFixed(3) + 'px',
        transform: 'translate(-50%, -50%)',
        touchAction: 'none',
        ...forcedColorAdjustNoneStyle,
      }
    },
  })

  const inputProps: Record<string, any> = {
    get type() {
      return 'range'
    },
    get min() {
      return String(state.value.getChannelRange('hue').minValue)
    },
    get max() {
      return String(state.value.getChannelRange('hue').maxValue)
    },
    get step() {
      return String(state.value.getChannelRange('hue').step)
    },
    get 'aria-valuetext'() {
      return `${state.value.formatChannelValue('hue', locale.locale)}, ${state.value.getHueName(locale.locale)}`
    },
    get disabled() {
      return isDisabled() || undefined
    },
    get value() {
      return `${state.value.getChannelValue('hue')}`
    },
    get name() {
      return toValue(props.name)
    },
    get form() {
      return toValue(props.form)
    },
    get 'aria-errormessage'() {
      return toValue(props['aria-errormessage'])
    },
    get 'aria-describedby'() {
      return toValue(props['aria-describedby'])
    },
    get 'aria-details'() {
      return toValue(props['aria-details'])
    },
    get id() {
      return inputLabelling().id
    },
    get 'aria-label'() {
      return inputLabelling()['aria-label']
    },
    get 'aria-labelledby'() {
      return inputLabelling()['aria-labelledby']
    },
    get style() {
      return visuallyHiddenProps.style
    },
    onChange: (e: Event) => {
      const target = getEventTarget(e) as HTMLInputElement | null
      if (target) {
        state.setHue(parseFloat(target.value))
      }
    },
    onInput: (e: Event) => {
      const target = getEventTarget(e) as HTMLInputElement | null
      if (target) {
        state.setHue(parseFloat(target.value))
      }
    },
  }

  return {
    trackProps,
    thumbProps,
    inputProps,
  }
}
