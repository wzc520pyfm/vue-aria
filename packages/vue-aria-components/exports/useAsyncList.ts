/*
 * Public surface of `vue-aria-components` `useAsyncList`, aligned with
 * `react-aria-components@1.22.1`
 * (`packages/react-aria-components/exports/useAsyncList.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Does not alias async type names. Does not re-export Collection /
 * ListBox / GridList / Tree / Table / DEFAULT_SLOT.
 */

export {useAsyncList} from 'vue-stately/useAsyncList'
export type {
  AsyncListOptions,
  AsyncListData,
  AsyncListLoadFunction,
  AsyncListLoadOptions,
  AsyncListStateUpdate,
} from 'vue-stately/useAsyncList'
