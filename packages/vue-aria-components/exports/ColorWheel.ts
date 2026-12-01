/*
 * Public surface of `vue-aria-components` ColorWheel, aligned with
 * `react-aria-components@1.22.1` (`packages/react-aria-components/exports/ColorWheel.ts`
 * at adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Re-exports ColorThumb like official.
 */

export {
  ColorWheel,
  ColorWheelContext,
  ColorWheelTrack,
  ColorWheelTrackContext,
  ColorWheelStateContext,
} from '../src/ColorWheel'
export type {
  ColorWheelProps,
  ColorWheelRenderProps,
  ColorWheelTrackProps,
  ColorWheelTrackRenderProps,
} from '../src/ColorWheel'
export type {ColorWheelState} from 'vue-stately/useColorWheelState'

export {parseColor, getColorChannels} from 'vue-stately/Color'
export type {
  ColorSpace,
  ColorChannel,
  Color,
  ColorFormat,
  ColorAxes,
  ColorChannelRange,
} from 'vue-stately/Color'

export {ColorThumb} from '../src/ColorThumb'
export type {ColorThumbProps, ColorThumbRenderProps} from '../src/ColorThumb'
