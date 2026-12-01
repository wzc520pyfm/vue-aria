/*
 * Port of `packages/react-aria/src/grid/useGridSelectionAnnouncement.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 * Private — not exported.
 */

import {watch} from 'vue'
import type {Key, ListState} from 'vue-stately/useListState'
import type {Selection} from 'vue-stately/useMultipleSelectionState'
import {announce} from '../live-announcer/LiveAnnouncer'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import gridStrings from '../i18n/gridStrings'

export interface GridSelectionAnnouncementProps {
  getRowText?: (key: Key) => string
}

function diffSelection(a: Selection, b: Selection | null | undefined): Set<Key> {
  const res = new Set<Key>()
  if (a === 'all' || b === 'all' || b == null) return res
  for (const key of (a as Set<Key>).keys()) {
    if (!(b as Set<Key>).has(key)) res.add(key)
  }
  return res
}

/**
 * Announces selection changes for grid-like collections via a live region.
 */
export function useGridSelectionAnnouncement<T>(
  props: GridSelectionAnnouncementProps,
  state: ListState<T>,
): void {
  const stringFormatter = useLocalizedStringFormatter(gridStrings, '@react-aria/grid')
  // SelectionManager exposes rawSelection; the public manager interface may not.
  const manager = state.selectionManager as any
  let lastSelection: Selection | null = manager.rawSelection ?? manager.selectedKeys

  const getRowText =
    props.getRowText ??
    ((key: Key) => {
      const item = state.collection.value.getItem(key)
      return item?.textValue ?? ''
    })

  const announceSelectionChange = () => {
    const selection: Selection = manager.rawSelection ?? manager.selectedKeys
    if (!manager.isFocused || selection === lastSelection) {
      lastSelection = selection
      return
    }

    const addedKeys = diffSelection(selection, lastSelection)
    const removedKeys = diffSelection(lastSelection ?? new Set(), selection)
    const isReplace = manager.selectionBehavior === 'replace'
    const messages: string[] = []
    const selectedKeys: Set<Key> = manager.selectedKeys as Set<Key>
    const selectionIsAll = selection === 'all'
    const lastIsAll = lastSelection === 'all'
    const lastSize =
      lastSelection == null || lastSelection === 'all' ? 0 : (lastSelection as Set<Key>).size
    const selectionSize = selectionIsAll ? 0 : (selection as Set<Key>).size

    if (selectedKeys.size === 1 && isReplace) {
      const firstKey = selectedKeys.keys().next().value
      if (firstKey != null && state.collection.value.getItem(firstKey)) {
        const currentSelectionText = getRowText(firstKey)
        if (currentSelectionText) {
          messages.push(stringFormatter.format('selectedItem', {item: currentSelectionText}))
        }
      }
    } else if (addedKeys.size === 1 && removedKeys.size === 0) {
      const firstKey = addedKeys.keys().next().value
      if (firstKey != null) {
        const addedText = getRowText(firstKey)
        if (addedText) {
          messages.push(stringFormatter.format('selectedItem', {item: addedText}))
        }
      }
    } else if (removedKeys.size === 1 && addedKeys.size === 0) {
      const firstKey = removedKeys.keys().next().value
      if (firstKey != null && state.collection.value.getItem(firstKey)) {
        const removedText = getRowText(firstKey)
        if (removedText) {
          messages.push(stringFormatter.format('deselectedItem', {item: removedText}))
        }
      }
    }

    if (manager.selectionMode === 'multiple') {
      if (
        messages.length === 0 ||
        selectionIsAll ||
        selectionSize > 1 ||
        lastIsAll ||
        lastSize > 1
      ) {
        messages.push(
          selectionIsAll
            ? stringFormatter.format('selectedAll')
            : stringFormatter.format('selectedCount', {count: selectedKeys.size}),
        )
      }
    }

    if (messages.length > 0) {
      announce(messages.join(' '))
    }

    lastSelection = selection
  }

  watch(
    () => [manager.rawSelection ?? manager.selectedKeys, manager.isFocused] as const,
    () => {
      if (manager.isFocused) {
        announceSelectionChange()
      } else {
        const raf = requestAnimationFrame(announceSelectionChange)
        return () => cancelAnimationFrame(raf)
      }
    },
  )
}
