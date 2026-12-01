/*
 * Port of `react-aria@3.53.1` `useColorAreaGradient`
 * (`packages/react-aria/src/color/useColorAreaGradient.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Private helper — not publicly exported. Returned style
 * props are plain objects with live getters.
 */

import type {Color, ColorChannel} from 'vue-stately/Color'
import {parseColor} from 'vue-stately/Color'
import type {ColorAreaState} from 'vue-stately/useColorAreaState'

const hue = (color: Color) =>
  [0, 60, 120, 180, 240, 300, 360]
    .map((h) => color.withChannelValue('hue', h).toString('css'))
    .join(', ')
const saturation = (color: Color) => `${color.withChannelValue('saturation', 0)}, transparent`

const hslChannels: Record<string, (color: Color) => string> = {
  hue,
  saturation,
  lightness: () => 'black, transparent, white',
}

const hsbChannels: Record<string, (color: Color) => string> = {
  hue,
  saturation,
  brightness: () => 'black, transparent',
}

interface Gradients {
  colorAreaStyleProps: {
    style: Record<string, any>
  }
  thumbStyleProps: {
    style: Record<string, any>
  }
}

interface ColorAreaGradientProps {
  direction: () => 'ltr' | 'rtl'
  state: ColorAreaState
  zChannel: () => ColorChannel
  xChannel: () => ColorChannel
  yChannel: () => ColorChannel
}

function defineLive(target: object, key: string, get: () => unknown) {
  Object.defineProperty(target, key, {get, enumerable: true, configurable: true})
}

/**
 * Builds the CSS gradient background and thumb positioning styles for a color area.
 * Internal — do not export from the package public surface.
 */
export function useColorAreaGradient({
  direction,
  state,
  zChannel,
  xChannel,
  yChannel,
}: ColorAreaGradientProps): Gradients {
  const forcedColorAdjustNoneStyle = {forcedColorAdjust: 'none'} as const

  const colorAreaStyle: Record<string, any> = {
    position: 'relative',
    touchAction: 'none',
    ...forcedColorAdjustNoneStyle,
  }
  defineLive(colorAreaStyle, 'background', () => {
    const end = direction() === 'rtl' ? 'left' : 'right'
    const zValue = state.value.getChannelValue(zChannel())
    const x = xChannel()
    const y = yChannel()
    const z = zChannel()

    switch (state.value.getColorSpace()) {
      case 'rgb': {
        const rgb = parseColor('rgb(0, 0, 0)')
        return [
          `linear-gradient(to ${end}, ${rgb.withChannelValue(x, 0)}, ${rgb.withChannelValue(x, 255)})`,
          `linear-gradient(to top, ${rgb.withChannelValue(y, 0)}, ${rgb.withChannelValue(y, 255)})`,
          rgb.withChannelValue(z, zValue),
        ].join(',')
      }
      case 'hsl': {
        const channels = state.value.getColorChannels()
        const value = parseColor('hsl(0, 100%, 50%)').withChannelValue(z, zValue)
        const bg = channels
          .filter((c) => c !== z)
          .map((c) => `linear-gradient(to ${c === x ? end : 'top'}, ${hslChannels[c](value)})`)
          .reverse()
        if (z === 'hue') {
          bg.push(value.toString('css'))
        }
        return bg.join(', ')
      }
      case 'hsb': {
        const channels = state.value.getColorChannels()
        const value = parseColor('hsb(0, 100%, 100%)').withChannelValue(z, zValue)
        const bg = channels
          .filter((c) => c !== z)
          .map((c) => `linear-gradient(to ${c === x ? end : 'top'}, ${hsbChannels[c](value)})`)
          .reverse()
        if (z === 'hue') {
          bg.push(value.toString('css'))
        }
        return bg.join(', ')
      }
      default:
        return undefined
    }
  })
  defineLive(colorAreaStyle, 'backgroundBlendMode', () =>
    state.value.getColorSpace() === 'rgb' ? 'screen' : undefined,
  )

  const thumbStyle: Record<string, any> = {
    position: 'absolute',
    transform: 'translate(-50%, -50%)',
    touchAction: 'none',
    ...forcedColorAdjustNoneStyle,
  }
  defineLive(thumbStyle, 'left', () => {
    let {x} = state.getThumbPosition()
    if (direction() === 'rtl') {
      x = 1 - x
    }
    return `${x * 100}%`
  })
  defineLive(thumbStyle, 'top', () => {
    const {y} = state.getThumbPosition()
    return `${y * 100}%`
  })

  return {
    colorAreaStyleProps: {style: colorAreaStyle},
    thumbStyleProps: {style: thumbStyle},
  }
}
