/*
 * Port of `packages/react-aria/src/gridlist/useGridListSection.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1).
 */

import type {Ref} from 'vue'
import type {ListState} from 'vue-stately/useListState'
import {useId, useSlotId} from '../utils/useId'
import {useLabels} from '../label/useLabel'

export interface AriaGridListSectionProps {
  /** An accessibility label for the section. Required if `heading` is not present. */
  'aria-label'?: string
}

export interface GridListSectionAria {
  /** Props for the wrapper list item. */
  rowProps: Record<string, any>
  /** Props for the heading element, if any. */
  rowHeaderProps: Record<string, any>
  /** Props for the grid's row group element. */
  rowGroupProps: Record<string, any>
}

/**
 * Provides the behavior and accessibility implementation for a section in a grid list.
 */
export function useGridListSection<T>(
  props: AriaGridListSectionProps,
  _state: ListState<T>,
  _ref: Ref<HTMLElement | null>,
): GridListSectionAria {
  const {'aria-label': ariaLabel} = props
  const headingId = useId('vue-aria-gridlist-section-heading')
  const resolvedHeadingId = useSlotId(headingId)
  const labelProps = useLabels({
    'aria-label': ariaLabel,
    get 'aria-labelledby'() {
      return resolvedHeadingId.value
    },
  })

  return {
    rowProps: {
      role: 'row',
    },
    rowHeaderProps: {
      get id() {
        return headingId.value
      },
      role: 'rowheader',
    },
    rowGroupProps: {
      role: 'rowgroup',
      ...labelProps,
    },
  }
}
