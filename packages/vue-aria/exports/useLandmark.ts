/*
 * Public surface of `vue-aria` landmark navigation, aligned with
 * `react-aria@3.53.1` (`packages/react-aria/exports/useLandmark.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 *
 * Official barrel exports only `useLandmark` and the listed types —
 * `UNSTABLE_createLandmarkController` is source-module-internal only.
 */

export type {
  AriaLandmarkRole,
  AriaLandmarkProps,
  LandmarkAria,
  LandmarkController,
  LandmarkControllerOptions,
} from '../src/landmark/useLandmark'
export {useLandmark} from '../src/landmark/useLandmark'
