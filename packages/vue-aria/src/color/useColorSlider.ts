/*
 * Port of `react-aria@3.53.1` `useColorSlider`
 * (`packages/react-aria/src/color/useColorSlider.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Builds channel gradient backgrounds and appends hue/color
 * name to aria-valuetext via live getters. Returned *Props are plain objects.
 */

import type {ColorSliderProps, ColorSliderState} from 'vue-stately/useColorSliderState'
import {toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import {useLocale} from '../i18n/I18nProvider'
import {useSlider} from '../slider/useSlider'
import {useSliderThumb} from '../slider/useSliderThumb'
import {useVisuallyHidden} from '../visually-hidden/VisuallyHidden'
import {mergeProps} from '../utils/mergeProps'

export interface AriaColorSliderProps extends ColorSliderProps {
  id?: MaybeRefOrGetter<string | undefined>
  name?: MaybeRefOrGetter<string | undefined>
  form?: MaybeRefOrGetter<string | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
}

export interface AriaColorSliderOptions extends AriaColorSliderProps {
  /** A ref for the track element. */
  trackRef: Ref<Element | null>
  /** A ref for the input element. */
  inputRef: Ref<HTMLInputElement | null>
}

export interface ColorSliderAria {
  /** Props for the label element. */
  labelProps: Record<string, any>
  /** Props for the track element. */
  trackProps: Record<string, any>
  /** Props for the thumb element. */
  thumbProps: Record<string, any>
  /** Props for the visually hidden range input element. */
  inputProps: Record<string, any>
  /** Props for the output element, displaying the value of the color slider. */
  outputProps: Record<string, any>
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Provides the behavior and accessibility implementation for a color slider component.
 * Color sliders allow users to adjust an individual channel of a color value.
 */
export function useColorSlider(
  props: AriaColorSliderOptions,
  state: ColorSliderState,
): ColorSliderAria {
  const channel = () => toValue(props.channel)
  const orientation = () => toValue(props.orientation)
  const locale = useLocale()

  // Provide a default aria-label if there is no other label provided.
  const resolvedAriaLabel = () => {
    const ariaLabel = toValue(props['aria-label'])
    if (toValue(props.label) || ariaLabel || toValue(props['aria-labelledby'])) {
      return ariaLabel
    }
    return state.value.getChannelName(channel(), locale.locale)
  }

  const {groupProps, trackProps, labelProps, outputProps} = useSlider(
    {
      ...props,
      'aria-label': () => resolvedAriaLabel(),
    } as any,
    state,
    props.trackRef,
  )
  const {inputProps: thumbInputProps, thumbProps: rawThumbProps} = useSliderThumb(
    {
      index: 0,
      orientation: () => orientation(),
      isDisabled: () => toValue(props.isDisabled),
      name: () => toValue(props.name),
      form: () => toValue(props.form),
      trackRef: props.trackRef,
      inputRef: props.inputRef,
    },
    state,
  )

  const generateBackground = () => {
    const value = state.getDisplayColor()
    const ch = channel()
    let to: string
    if (orientation() === 'vertical') {
      to = 'top'
    } else if (locale.direction === 'ltr') {
      to = 'right'
    } else {
      to = 'left'
    }
    switch (ch) {
      case 'hue': {
        const stops = [0, 60, 120, 180, 240, 300, 360]
          .map((hue) => value.withChannelValue('hue', hue).toString('css'))
          .join(', ')
        return `linear-gradient(to ${to}, ${stops})`
      }
      case 'lightness': {
        // Extra middle stop so the hue shows up at all (otherwise black→white).
        const min = state.getThumbMinValue(0)
        const max = state.getThumbMaxValue(0)
        const start = value.withChannelValue(ch, min).toString('css')
        const middle = value.withChannelValue(ch, (max - min) / 2).toString('css')
        const end = value.withChannelValue(ch, max).toString('css')
        return `linear-gradient(to ${to}, ${start}, ${middle}, ${end})`
      }
      case 'saturation':
      case 'brightness':
      case 'red':
      case 'green':
      case 'blue':
      case 'alpha': {
        const start = value.withChannelValue(ch, state.getThumbMinValue(0)).toString('css')
        const end = value.withChannelValue(ch, state.getThumbMaxValue(0)).toString('css')
        return `linear-gradient(to ${to}, ${start}, ${end})`
      }
      default:
        throw new Error('Unknown color channel: ' + ch)
    }
  }

  const forcedColorAdjustNoneStyle = {forcedColorAdjust: 'none'} as const

  const {visuallyHiddenProps} = useVisuallyHidden({
    style: {
      opacity: '0.0001',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
    },
  })

  const trackOut = mergeProps(groupProps, trackProps)
  defineLive(trackOut, 'style', () => ({
    ...trackProps.style,
    ...forcedColorAdjustNoneStyle,
    background: generateBackground(),
  }))

  const inputProps = {...thumbInputProps}
  // Official mutates aria-valuetext each render; keep it live here.
  const baseValueTextDesc = Object.getOwnPropertyDescriptor(thumbInputProps, 'aria-valuetext')
  defineLive(inputProps, 'aria-valuetext', () => {
    const base =
      typeof baseValueTextDesc?.get === 'function'
        ? baseValueTextDesc.get.call(thumbInputProps)
        : thumbInputProps['aria-valuetext']
    const value = state.getDisplayColor()
    const ch = channel()
    if (ch === 'hue') {
      return `${base}, ${value.getHueName(locale.locale)}`
    }
    if (ch !== 'alpha') {
      return `${base}, ${value.getColorName(locale.locale)}`
    }
    return base
  })
  defineLive(inputProps, 'style', () => ({
    ...thumbInputProps.style,
    ...visuallyHiddenProps.style,
  }))

  const thumbProps = {...rawThumbProps}
  defineLive(thumbProps, 'style', () => ({
    ...rawThumbProps.style,
    ...forcedColorAdjustNoneStyle,
  }))

  return {
    trackProps: trackOut,
    inputProps,
    thumbProps,
    labelProps,
    outputProps,
  }
}
