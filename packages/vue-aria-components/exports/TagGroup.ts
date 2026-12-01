/*
 * Public surface for `vue-aria-components/TagGroup`, aligned with
 * `packages/react-aria-components/exports/TagGroup.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria-components@1.22.1), minus intentional omissions:
 * SelectionIndicator, DEFAULT_SLOT, and duplicate Collection / Button /
 * Label / Text re-exports (those keep their own subpaths). ListStateContext
 * is also omitted from this subpath (official does not export it here).
 */

export {
  TagGroup,
  TagList,
  Tag,
  TagGroupContext,
  TagListContext,
} from '../src/TagGroup'

export type {
  TagGroupProps,
  TagListProps,
  TagListRenderProps,
  TagProps,
  TagRenderProps,
} from '../src/TagGroup'

export type {Key} from 'vue-stately/useListState'
export type {Selection, SelectionMode} from 'vue-stately/useMultipleSelectionState'
