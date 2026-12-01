/*
 * Public surface of `vue-aria-components` ColorSwatchPicker, aligned with
 * `react-aria-components@1.22.1` (`packages/react-aria-components/exports/ColorSwatchPicker.ts`
 * at adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 */

export {
  ColorSwatchPicker,
  ColorSwatchPickerItem,
  ColorSwatchPickerContext,
} from '../src/ColorSwatchPicker'
export type {
  ColorSwatchPickerProps,
  ColorSwatchPickerRenderProps,
  ColorSwatchPickerItemProps,
  ColorSwatchPickerItemRenderProps,
} from '../src/ColorSwatchPicker'

export {parseColor, getColorChannels} from 'vue-stately/Color'
export type {
  ColorSpace,
  ColorChannel,
  Color,
  ColorFormat,
  ColorAxes,
  ColorChannelRange,
} from 'vue-stately/Color'

export {ColorSwatch} from '../src/ColorSwatch'
export type {ColorSwatchProps, ColorSwatchRenderProps} from '../src/ColorSwatch'
