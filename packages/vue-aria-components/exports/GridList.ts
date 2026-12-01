/*
 * Public surface for `vue-aria-components/GridList`, aligned with
 * `packages/react-aria-components/exports/GridList.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria-components@1.22.1), minus intentional omissions:
 * SelectionIndicator, DnD types, and duplicate Collection/Button/Checkbox/Text
 * re-exports (those keep their own subpaths). DEFAULT_SLOT stays root-only.
 */

export {
  GridListLoadMoreItem,
  GridList,
  GridListItem,
  GridListContext,
  GridListHeader,
  GridListHeaderContext,
  GridListSection,
  ListStateContext,
} from '../src/GridList'

export type {
  GridListHeaderProps,
  GridListProps,
  GridListRenderProps,
  GridListItemProps,
  GridListItemRenderProps,
  GridListLoadMoreItemProps,
  GridListSectionProps,
} from '../src/GridList'

export type {Key} from 'vue-stately/useListState'
export type {Selection, SelectionMode} from 'vue-stately/useMultipleSelectionState'
export type {ListState} from 'vue-stately/useListState'
