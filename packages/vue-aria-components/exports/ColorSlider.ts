/*
 * Public surface of `vue-aria-components` ColorSlider, aligned with
 * `react-aria-components@1.22.1` (`packages/react-aria-components/exports/ColorSlider.ts`
 * at adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * minus intentional omission: does NOT re-export SliderOutput / SliderTrack
 * (those stay on the Slider subpath). Re-exports ColorThumb like official.
 */

export {ColorSlider, ColorSliderContext, ColorSliderStateContext} from '../src/ColorSlider'
export type {ColorSliderProps, ColorSliderRenderProps} from '../src/ColorSlider'
export type {ColorSliderState} from 'vue-stately/useColorSliderState'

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
