/*
 * Public surface for `vue-aria/useGridList`, aligned with
 * `packages/react-aria/exports/useGridList.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1).
 *
 * Private helpers (`useHasTabbableChild`, `useSelectableList`,
 * `useGridSelectionAnnouncement`, `useHighlightSelectionDescription`,
 * listMap / getRowId) stay private.
 */

export {useGridList} from '../src/gridlist/useGridList'
export {useGridListItem} from '../src/gridlist/useGridListItem'
export {useGridListSelectionCheckbox} from '../src/gridlist/useGridListSelectionCheckbox'
export {useGridListSection} from '../src/gridlist/useGridListSection'

export type {
  AriaGridListOptions,
  AriaGridListProps,
  GridListAria,
  GridListProps,
} from '../src/gridlist/useGridList'
export type {AriaGridListItemOptions, GridListItemAria} from '../src/gridlist/useGridListItem'
export type {
  AriaGridListSectionProps,
  GridListSectionAria,
} from '../src/gridlist/useGridListSection'
export type {
  AriaGridSelectionCheckboxProps,
  GridSelectionCheckboxAria,
} from '../src/grid/useGridSelectionCheckbox'
