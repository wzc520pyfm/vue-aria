/*
 * Port of `packages/react-aria/src/grid/useGridSelectionCheckbox.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1). Private — types re-exported via useGridListSelectionCheckbox.
 */

import type {Key, ListState} from 'vue-stately/useListState'
import {useId} from '../utils/useId'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import gridStrings from '../i18n/gridStrings'
import type {AriaCheckboxProps} from '../checkbox/useCheckbox'

export interface AriaGridSelectionCheckboxProps {
  /** A unique key for the checkbox. */
  key: Key
}

export interface GridSelectionCheckboxAria {
  /** Props for the row selection checkbox element. */
  checkboxProps: AriaCheckboxProps
}

/**
 * Provides the behavior and accessibility implementation for a selection checkbox in a grid.
 */
export function useGridSelectionCheckbox<T>(
  props: AriaGridSelectionCheckboxProps,
  state: ListState<T>,
): GridSelectionCheckboxAria {
  const manager = state.selectionManager
  const checkboxId = useId('vue-aria-grid-checkbox')
  const stringFormatter = useLocalizedStringFormatter(gridStrings, '@react-aria/grid')
  const key = () => props.key

  // Returned shape matches official GridSelectionCheckboxAria / AriaCheckboxProps
  // (isSelected + onChange for the RAC Checkbox context consumer).
  return {
    checkboxProps: {
      get id() {
        return checkboxId.value
      },
      get 'aria-label'() {
        return stringFormatter.format('select')
      },
      get isSelected() {
        return manager.isSelected(key())
      },
      get isDisabled() {
        return !manager.canSelectItem(key())
      },
      onChange: () => manager.toggleSelection(key()),
    } as AriaCheckboxProps,
  }
}
