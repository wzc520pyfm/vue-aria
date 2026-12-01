/*
 * Port of `packages/react-aria/src/gridlist/useGridListSelectionCheckbox.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1).
 */

import {toValue, type MaybeRefOrGetter} from 'vue'
import type {Key, ListState} from 'vue-stately/useListState'
import {
  useGridSelectionCheckbox,
  type AriaGridSelectionCheckboxProps,
  type GridSelectionCheckboxAria,
} from '../grid/useGridSelectionCheckbox'
import {getRowId} from './utils'

export type {AriaGridSelectionCheckboxProps, GridSelectionCheckboxAria}

/**
 * Provides the behavior and accessibility implementation for a selection checkbox in a grid list.
 */
export function useGridListSelectionCheckbox<T>(
  props: AriaGridSelectionCheckboxProps | {key: MaybeRefOrGetter<Key>},
  state: ListState<T>,
): GridSelectionCheckboxAria {
  const key = () => toValue((props as any).key) as Key
  const {checkboxProps} = useGridSelectionCheckbox(
    {
      get key() {
        return key()
      },
    },
    state,
  )

  // Keep live getters — do not object-spread checkboxProps (that snapshots).
  const out: Record<string, any> = {}
  for (const name of Object.keys(checkboxProps)) {
    if (name === 'onChange') {
      Object.defineProperty(out, name, {
        value: () => (checkboxProps as any).onChange?.(),
        enumerable: true,
        configurable: true,
        writable: true,
      })
      continue
    }
    Object.defineProperty(out, name, {
      get: () => (checkboxProps as any)[name],
      enumerable: true,
      configurable: true,
    })
  }
  Object.defineProperty(out, 'aria-labelledby', {
    get: () => `${checkboxProps.id} ${getRowId(state, key())}`,
    enumerable: true,
    configurable: true,
  })

  return {checkboxProps: out as any}
}
