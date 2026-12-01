/*
 * Public surface of `vue-aria` ColorField, aligned with
 * `react-aria@3.53.1` (`packages/react-aria/exports/useColorField.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Official exports both `useColorField` and `useColorChannelField` from this
 * single entry — no separate useColorChannelField subpath.
 */

export {useColorField} from '../src/color/useColorField'
export {useColorChannelField} from '../src/color/useColorChannelField'
export type {AriaColorFieldProps, ColorFieldAria} from '../src/color/useColorField'
export type {
  AriaColorChannelFieldProps,
  ColorChannelFieldAria,
} from '../src/color/useColorChannelField'
