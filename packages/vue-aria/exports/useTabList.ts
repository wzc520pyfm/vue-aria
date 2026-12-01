/**
 * Public surface of `vue-aria/useTabList`, aligned with
 * `packages/react-aria/exports/useTabList.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1).
 *
 * Official this subpath also exports `Orientation`; reuse the existing
 * `Orientation` type from `useSlider` (also on the package root). Do not
 * define a conflicting second type. `TabsKeyboardDelegate`, `tabsIds`,
 * `generateId`, and `useHasTabbableChild` stay private.
 */

export {useTab} from '../src/tabs/useTab'
export type {AriaTabProps, TabAria} from '../src/tabs/useTab'

export {useTabList} from '../src/tabs/useTabList'
export type {
  AriaTabListProps,
  AriaTabListOptions,
  TabListAria,
} from '../src/tabs/useTabList'

export {useTabPanel} from '../src/tabs/useTabPanel'
export type {AriaTabPanelProps, TabPanelAria} from '../src/tabs/useTabPanel'

export type {Orientation} from '../src/slider/useSlider'
