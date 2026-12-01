/*
 * Public surface of `vue-aria` clipboard, aligned with
 * `react-aria@3.53.1` (`packages/react-aria/exports/useClipboard.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 *
 * Official barrel exports only `useClipboard` and the listed types —
 * `DIRECTORY_DRAG_TYPE`, `is*DropItem`, `useDrag`, and `useDrop` are not
 * publicized in this slice.
 */

export type {ClipboardProps, ClipboardResult} from '../src/dnd/useClipboard'
export {useClipboard} from '../src/dnd/useClipboard'
export type {
  DirectoryDropItem,
  DragItem,
  DropItem,
  FileDropItem,
  TextDropItem,
} from '../src/dnd/useClipboard'
