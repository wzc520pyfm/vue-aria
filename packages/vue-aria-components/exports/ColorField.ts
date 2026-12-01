/*
 * Public surface of `vue-aria-components` ColorField, aligned with
 * `react-aria-components@1.22.1` (`packages/react-aria-components/exports/ColorField.ts`
 * at adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * minus intentional omissions: does NOT re-export Input / Label / Text /
 * FieldError (those keep their own subpaths; FieldError remains deferred).
 */

export {ColorField, ColorFieldContext, ColorFieldStateContext} from '../src/ColorField'
export type {ColorFieldProps, ColorFieldRenderProps} from '../src/ColorField'
export type {ColorFieldState} from 'vue-stately/useColorFieldState'

export {parseColor, getColorChannels} from 'vue-stately/Color'
export type {
  ColorSpace,
  ColorChannel,
  Color,
  ColorFormat,
  ColorAxes,
  ColorChannelRange,
} from 'vue-stately/Color'
