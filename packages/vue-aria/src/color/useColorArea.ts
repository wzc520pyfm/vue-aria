/*
 * Port of `react-aria@3.53.1` `useColorArea`
 * (`packages/react-aria/src/color/useColorArea.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Uses internal `useMove` for pointer/keyboard. Returned
 * *Props are plain objects with live getters.
 */

import type {ColorAreaProps, ColorAreaState} from 'vue-stately/useColorAreaState'
import type {ColorChannel} from 'vue-stately/Color'
import {ref, toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import {useColorAreaGradient} from './useColorAreaGradient'
import {useFocus} from '../interactions/useFocus'
import {useFocusWithin} from '../interactions/useFocusWithin'
import {useFormReset} from '../utils/useFormReset'
import {useGlobalListeners} from '../utils/useGlobalListeners'
import {useKeyboard} from '../interactions/useKeyboard'
import {useLabels} from '../label/useLabel'
import {useLocale} from '../i18n/I18nProvider'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import {useMove} from '../interactions/useMove'
import {useVisuallyHidden} from '../visually-hidden/VisuallyHidden'
import {isAndroid, isIOS} from '../utils/platform'
import {mergeProps} from '../utils/mergeProps'
import {useId} from '../utils/useId'
import colorStrings from '../i18n/colorStrings'

export interface AriaColorAreaProps extends ColorAreaProps {
  /**
   * The name of the x channel input element, used when submitting an HTML form. See
   * [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
   */
  xName?: MaybeRefOrGetter<string | undefined>
  /**
   * The name of the y channel input element, used when submitting an HTML form. See
   * [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
   */
  yName?: MaybeRefOrGetter<string | undefined>
  /**
   * The `<form>` element to associate the ColorArea with.
   * The value of this attribute must be the id of a `<form>` in the same document.
   * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input#form).
   */
  form?: MaybeRefOrGetter<string | undefined>
  id?: MaybeRefOrGetter<string | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
}

export interface ColorAreaAria {
  /** Props for the color area container element. */
  colorAreaProps: Record<string, any>
  /** Props for the thumb element. */
  thumbProps: Record<string, any>
  /** Props for the visually hidden horizontal range input element. */
  xInputProps: Record<string, any>
  /** Props for the visually hidden vertical range input element. */
  yInputProps: Record<string, any>
}

export interface AriaColorAreaOptions extends AriaColorAreaProps {
  /** A ref to the input that represents the x axis of the color area. */
  inputXRef: Ref<HTMLInputElement | null>
  /** A ref to the input that represents the y axis of the color area. */
  inputYRef: Ref<HTMLInputElement | null>
  /** A ref to the color area containing element. */
  containerRef: Ref<Element | null>
}

function focusWithoutScrolling(element: HTMLElement) {
  element.focus({preventScroll: true})
}

/**
 * Provides the behavior and accessibility implementation for a color area component. Color area
 * allows users to adjust two channels of an RGB, HSL or HSB color value against a two-dimensional
 * gradient background.
 */
export function useColorArea(props: AriaColorAreaOptions, state: ColorAreaState): ColorAreaAria {
  const isDisabled = () => Boolean(toValue(props.isDisabled))
  const stringFormatter = useLocalizedStringFormatter(colorStrings as any, '@react-aria/color')
  const {addGlobalListener, removeGlobalListener} = useGlobalListeners()
  const locale = useLocale()

  const focusedInput = ref<'x' | 'y' | null>(null)
  const focusInput = (inputRef: Ref<HTMLInputElement | null> = props.inputXRef) => {
    if (inputRef.value) {
      focusWithoutScrolling(inputRef.value)
    }
  }

  useFormReset(props.inputXRef, () => state.defaultValue, (value) => state.setValue(value as any))

  const valueChangedViaKeyboard = ref(false)
  const valueChangedViaInputChangeEvent = ref(false)
  const xChannel = () => state.channels.xChannel
  const yChannel = () => state.channels.yChannel
  const zChannel = () => state.channels.zChannel

  let currentPosition: {x: number; y: number} | null = null

  const keyboardUpdate = (
    cb: () => void,
    inputRef: Ref<HTMLInputElement | null>,
    input: 'x' | 'y',
  ) => {
    state.setDragging(true)
    valueChangedViaKeyboard.value = true
    cb()
    state.setDragging(false)
    focusInput(inputRef)
    focusedInput.value = input
  }

  const {keyboardProps} = useKeyboard({
    shortcuts: {
      PageUp: () =>
        keyboardUpdate(() => state.incrementY(state.yChannelPageStep), props.inputYRef, 'y'),
      PageDown: () =>
        keyboardUpdate(() => state.decrementY(state.yChannelPageStep), props.inputYRef, 'y'),
      Home: () =>
        keyboardUpdate(
          () => {
            if (locale.direction === 'rtl') {
              state.incrementX(state.xChannelPageStep)
            } else {
              state.decrementX(state.xChannelPageStep)
            }
          },
          props.inputXRef,
          'x',
        ),
      End: () =>
        keyboardUpdate(
          () => {
            if (locale.direction === 'rtl') {
              state.decrementX(state.xChannelPageStep)
            } else {
              state.incrementX(state.xChannelPageStep)
            }
          },
          props.inputXRef,
          'x',
        ),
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
        currentPosition = state.getThumbPosition()
      }
      const {width, height} = props.containerRef.value?.getBoundingClientRect() || {
        width: 0,
        height: 0,
      }
      const valueChanged = dx !== 0 || dy !== 0
      if (pointerType === 'keyboard') {
        const deltaXValue =
          shiftKey && state.xChannelPageStep > state.xChannelStep
            ? state.xChannelPageStep
            : state.xChannelStep
        const deltaYValue =
          shiftKey && state.yChannelPageStep > state.yChannelStep
            ? state.yChannelPageStep
            : state.yChannelStep
        if ((dx > 0 && locale.direction === 'ltr') || (dx < 0 && locale.direction === 'rtl')) {
          state.incrementX(deltaXValue)
        } else if ((dx < 0 && locale.direction === 'ltr') || (dx > 0 && locale.direction === 'rtl')) {
          state.decrementX(deltaXValue)
        } else if (dy > 0) {
          state.decrementY(deltaYValue)
        } else if (dy < 0) {
          state.incrementY(deltaYValue)
        }
        valueChangedViaKeyboard.value = valueChanged
        focusedInput.value = valueChanged && Math.abs(dy) > Math.abs(dx) ? 'y' : 'x'
      } else {
        currentPosition.x += ((locale.direction === 'rtl' ? -1 : 1) * dx) / width
        currentPosition.y += dy / height
        state.setColorFromPoint(currentPosition.x, currentPosition.y)
      }
    },
    onMoveEnd() {
      isOnColorArea = false
      state.setDragging(false)
      const input = focusedInput.value === 'x' ? props.inputXRef : props.inputYRef
      focusInput(input)
    },
  }
  const {moveProps: movePropsThumb} = useMove(moveHandler)

  const {focusWithinProps} = useFocusWithin({
    onFocusWithinChange: (focusWithin: boolean) => {
      if (!focusWithin) {
        valueChangedViaKeyboard.value = false
        valueChangedViaInputChangeEvent.value = false
      }
    },
  })

  let currentPointer: number | null | undefined = undefined
  let isOnColorArea = false
  const {moveProps: movePropsContainer} = useMove({
    onMoveStart() {
      if (isOnColorArea) moveHandler.onMoveStart()
    },
    onMove(e) {
      if (isOnColorArea) moveHandler.onMove(e)
    },
    onMoveEnd() {
      if (isOnColorArea) moveHandler.onMoveEnd()
    },
  })

  const onThumbUp = (e: any) => {
    const id = e.pointerId ?? e.changedTouches?.[0]?.identifier
    if (id === currentPointer) {
      valueChangedViaKeyboard.value = false
      focusInput()
      state.setDragging(false)
      currentPointer = undefined
      isOnColorArea = false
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
      valueChangedViaKeyboard.value = false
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

  const onColorAreaUp = (e: any) => {
    const id = e.pointerId ?? e.changedTouches?.[0]?.identifier
    if (isOnColorArea && id === currentPointer) {
      isOnColorArea = false
      valueChangedViaKeyboard.value = false
      currentPointer = undefined
      state.setDragging(false)
      focusInput()
      if (typeof PointerEvent !== 'undefined') {
        removeGlobalListener(window, 'pointerup', onColorAreaUp, false)
      } else {
        removeGlobalListener(window, 'mouseup', onColorAreaUp, false)
        removeGlobalListener(window, 'touchend', onColorAreaUp, false)
      }
    }
  }

  const onColorAreaDown = (
    colorArea: Element,
    id: number | null | undefined,
    clientX: number,
    clientY: number,
  ) => {
    const rect = colorArea.getBoundingClientRect()
    const {width, height} = rect
    let x = (clientX - rect.x) / width
    const y = (clientY - rect.y) / height
    if (locale.direction === 'rtl') {
      x = 1 - x
    }
    if (
      x >= 0 &&
      x <= 1 &&
      y >= 0 &&
      y <= 1 &&
      !state.isDragging &&
      currentPointer === undefined
    ) {
      isOnColorArea = true
      valueChangedViaKeyboard.value = false
      currentPointer = id
      state.setColorFromPoint(x, y)
      focusInput()
      state.setDragging(true)
      if (typeof PointerEvent !== 'undefined') {
        addGlobalListener(window, 'pointerup', onColorAreaUp, false)
      } else {
        addGlobalListener(window, 'mouseup', onColorAreaUp, false)
        addGlobalListener(window, 'touchend', onColorAreaUp, false)
      }
    }
  }

  const onAreaPointerDown = (e: PointerEvent) => {
    if (isDisabled()) return
    if (e.pointerType === 'mouse' && (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey)) return
    onColorAreaDown(e.currentTarget as Element, e.pointerId, e.clientX, e.clientY)
  }
  const onAreaMouseDown = (e: MouseEvent) => {
    if (isDisabled()) return
    if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey) return
    onColorAreaDown(e.currentTarget as Element, undefined, e.clientX, e.clientY)
  }
  const onAreaTouchStart = (e: TouchEvent) => {
    if (isDisabled()) return
    onColorAreaDown(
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

  const colorAreaPointerProps =
    typeof PointerEvent !== 'undefined'
      ? {onPointerdown: onAreaPointerDown, onPointerDown: onAreaPointerDown}
      : {
          onMousedown: onAreaMouseDown,
          onMouseDown: onAreaMouseDown,
          onTouchstart: onAreaTouchStart,
          onTouchStart: onAreaTouchStart,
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

  const {focusProps: xInputFocusProps} = useFocus({
    onFocus: () => {
      focusedInput.value = 'x'
    },
  })
  const {focusProps: yInputFocusProps} = useFocus({
    onFocus: () => {
      focusedInput.value = 'y'
    },
  })

  const onChange = (e: Event) => {
    const target = e.target as HTMLInputElement
    valueChangedViaInputChangeEvent.value = true
    if (target === props.inputXRef.value) {
      state.setXValue(parseFloat(target.value))
    } else if (target === props.inputYRef.value) {
      state.setYValue(parseFloat(target.value))
    }
  }

  const isMobile = () => isIOS() || isAndroid()

  const getAriaValueTextForChannel = (channel: ColorChannel) => {
    const value = state.getDisplayColor()
    const isAfterInput = valueChangedViaInputChangeEvent.value || valueChangedViaKeyboard.value
    const nameAndValue = (ch: ColorChannel) =>
      stringFormatter.format('colorNameAndValue', {
        name: value.getChannelName(ch, locale.locale),
        value: value.formatChannelValue(ch, locale.locale),
      })
    return `${
      isAfterInput
        ? nameAndValue(channel)
        : [
            nameAndValue(channel),
            nameAndValue(channel === yChannel() ? xChannel() : yChannel()),
            nameAndValue(zChannel()),
          ].join(', ')
    }, ${value.getColorName(locale.locale)}`
  }

  const colorPickerLabel = () => stringFormatter.format('colorPicker')
  const generatedId = useId()
  const resolvedId = () => toValue(props.id) ?? generatedId.value

  const xInputLabelling = () => {
    const ariaLabel = toValue(props['aria-label'])
    return useLabels({
      id: resolvedId(),
      'aria-label': ariaLabel
        ? stringFormatter.format('colorInputLabel', {
            label: ariaLabel,
            channelLabel: colorPickerLabel(),
          })
        : colorPickerLabel(),
      'aria-labelledby': toValue(props['aria-labelledby']),
    })
  }

  const yInputLabelling = () => {
    const ariaLabel = toValue(props['aria-label'])
    return useLabels({
      id: resolvedId(),
      'aria-label': ariaLabel
        ? stringFormatter.format('colorInputLabel', {
            label: ariaLabel,
            channelLabel: colorPickerLabel(),
          })
        : colorPickerLabel(),
      'aria-labelledby': toValue(props['aria-labelledby']),
    })
  }

  const colorAreaLabelling = () => {
    const ariaLabel = toValue(props['aria-label'])
    const base = useLabels({
      id: resolvedId(),
      'aria-label': ariaLabel ? `${ariaLabel}, ${colorPickerLabel()}` : undefined,
      'aria-labelledby': toValue(props['aria-labelledby']),
    })
    if (!base['aria-label'] && !base['aria-labelledby'] && isMobile()) {
      return {...base, 'aria-label': colorPickerLabel()}
    }
    return base
  }

  const ariaRoleDescription = () => stringFormatter.format('twoDimensionalSlider')

  const {visuallyHiddenProps} = useVisuallyHidden({
    style: {
      opacity: '0.0001',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
    },
  })

  const {colorAreaStyleProps, thumbStyleProps} = useColorAreaGradient({
    direction: () => locale.direction,
    state,
    xChannel,
    yChannel,
    zChannel,
  })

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

  const colorAreaOut = mergeProps(colorAreaPointerProps, gatedMoveContainer, {
    get role() {
      return 'group'
    },
    get id() {
      return colorAreaLabelling().id
    },
    get 'aria-label'() {
      return colorAreaLabelling()['aria-label']
    },
    get 'aria-labelledby'() {
      return colorAreaLabelling()['aria-labelledby']
    },
    get style() {
      return colorAreaStyleProps.style
    },
  })

  const thumbOut = mergeProps(
    thumbPointerProps,
    focusWithinProps as any,
    gatedKeyboard,
    gatedMoveThumb,
    {
      get role() {
        return 'presentation'
      },
      get style() {
        return thumbStyleProps.style
      },
    },
  )

  const xInputProps: Record<string, any> = mergeProps(xInputFocusProps as any, {
    get type() {
      return 'range'
    },
    get min() {
      return state.value.getChannelRange(xChannel()).minValue
    },
    get max() {
      return state.value.getChannelRange(xChannel()).maxValue
    },
    get step() {
      return state.xChannelStep
    },
    get 'aria-roledescription'() {
      return ariaRoleDescription()
    },
    get 'aria-valuetext'() {
      return getAriaValueTextForChannel(xChannel())
    },
    get 'aria-orientation'() {
      return 'horizontal'
    },
    get 'aria-describedby'() {
      return toValue(props['aria-describedby'])
    },
    get 'aria-details'() {
      return toValue(props['aria-details'])
    },
    get disabled() {
      return isDisabled() || undefined
    },
    get value() {
      return state.value.getChannelValue(xChannel())
    },
    get name() {
      return toValue(props.xName)
    },
    get form() {
      return toValue(props.form)
    },
    get tabIndex() {
      return isMobile() || !focusedInput.value || focusedInput.value === 'x' ? undefined : -1
    },
    get 'aria-hidden'() {
      return isMobile() ||
        !focusedInput.value ||
        focusedInput.value === 'x' ||
        valueChangedViaKeyboard.value
        ? undefined
        : 'true'
    },
    get id() {
      return xInputLabelling().id
    },
    get 'aria-label'() {
      return xInputLabelling()['aria-label']
    },
    get 'aria-labelledby'() {
      return xInputLabelling()['aria-labelledby']
    },
    get style() {
      return visuallyHiddenProps.style
    },
    onChange,
    onInput: onChange,
  })

  const yInputProps: Record<string, any> = mergeProps(yInputFocusProps as any, {
    get type() {
      return 'range'
    },
    get min() {
      return state.value.getChannelRange(yChannel()).minValue
    },
    get max() {
      return state.value.getChannelRange(yChannel()).maxValue
    },
    get step() {
      return state.yChannelStep
    },
    get 'aria-roledescription'() {
      return ariaRoleDescription()
    },
    get 'aria-valuetext'() {
      return getAriaValueTextForChannel(yChannel())
    },
    get 'aria-orientation'() {
      return 'vertical'
    },
    get 'aria-describedby'() {
      return toValue(props['aria-describedby'])
    },
    get 'aria-details'() {
      return toValue(props['aria-details'])
    },
    get disabled() {
      return isDisabled() || undefined
    },
    get value() {
      return state.value.getChannelValue(yChannel())
    },
    get name() {
      return toValue(props.yName)
    },
    get form() {
      return toValue(props.form)
    },
    get tabIndex() {
      return isMobile() || focusedInput.value === 'y' ? undefined : -1
    },
    get 'aria-hidden'() {
      return isMobile() || focusedInput.value === 'y' || valueChangedViaKeyboard.value
        ? undefined
        : 'true'
    },
    get id() {
      return yInputLabelling().id
    },
    get 'aria-label'() {
      return yInputLabelling()['aria-label']
    },
    get 'aria-labelledby'() {
      return yInputLabelling()['aria-labelledby']
    },
    get style() {
      return visuallyHiddenProps.style
    },
    onChange,
    onInput: onChange,
  })

  return {
    colorAreaProps: colorAreaOut,
    thumbProps: thumbOut,
    xInputProps,
    yInputProps,
  }
}
