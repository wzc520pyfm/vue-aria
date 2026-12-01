/*
 * Public surface of `vue-stately` ColorField state, aligned with
 * `react-stately@3.51.0` (`packages/react-stately/exports/useColorFieldState.ts`
 * at adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 *
 * Official exports both `useColorFieldState` and `useColorChannelFieldState`
 * from this single entry — no separate useColorChannelFieldState subpath.
 */

export type {ColorFieldProps, ColorFieldState} from '../src/color/useColorFieldState'
export type {
  ColorChannelFieldProps,
  ColorChannelFieldState,
  ColorChannelFieldStateOptions,
} from '../src/color/useColorChannelFieldState'
export {useColorFieldState} from '../src/color/useColorFieldState'
export {useColorChannelFieldState} from '../src/color/useColorChannelFieldState'
