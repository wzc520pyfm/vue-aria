/*
 * Port of `packages/react-aria/src/gridlist/utils.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1). Private — not exported.
 */

import type {Key, ListState} from 'vue-stately/useListState'

export interface ListMapShared {
  id: string
  onAction?: (key: Key) => void
  linkBehavior?: 'action' | 'selection' | 'override'
  keyboardNavigationBehavior: 'arrow' | 'tab'
  shouldSelectOnPressUp?: boolean
}

/** Shared list metadata between useGridList / useGridListItem / selection checkbox. */
export const listMap: WeakMap<ListState<unknown>, ListMapShared> = new WeakMap()

export function normalizeKey(key: Key): string {
  if (typeof key === 'string') {
    return key.replace(/\s*/g, '')
  }
  return '' + key
}

export function getRowId<T>(state: ListState<T>, key: Key): string {
  const data = listMap.get(state as ListState<unknown>)
  if (!data?.id) {
    throw new Error('Unknown list')
  }
  return `${data.id}-${normalizeKey(key)}`
}
