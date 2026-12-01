/*
 * Port of `packages/react-aria/src/grid/useHighlightSelectionDescription.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 * Private — not exported.
 */

import {computed} from 'vue'
import type {MultipleSelectionManager} from 'vue-stately/useMultipleSelectionState'
import {useDescription} from '../utils/useDescription'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import {getInteractionModality} from '../interactions/focusVisible'
import gridStrings from '../i18n/gridStrings'

export interface HighlightSelectionDescriptionProps {
  selectionManager: MultipleSelectionManager
  hasItemActions?: boolean
}

/**
 * Computes the description for a grid selectable collection.
 */
export function useHighlightSelectionDescription(
  props: HighlightSelectionDescriptionProps,
): {'aria-describedby'?: string | undefined} {
  const stringFormatter = useLocalizedStringFormatter(gridStrings, '@react-aria/grid')

  const interactionDescription = computed(() => {
    const modality = getInteractionModality()
    const shouldLongPress =
      (modality === 'pointer' || modality === 'virtual' || modality == null) &&
      typeof window !== 'undefined' &&
      'ontouchstart' in window

    const selectionMode = props.selectionManager.selectionMode
    const selectionBehavior = props.selectionManager.selectionBehavior
    let message: string | undefined
    if (shouldLongPress) {
      message = stringFormatter.format('longPressToSelect')
    }
    return selectionBehavior === 'replace' && selectionMode !== 'none' && props.hasItemActions
      ? message
      : undefined
  })

  return useDescription(() => interactionDescription.value)
}
