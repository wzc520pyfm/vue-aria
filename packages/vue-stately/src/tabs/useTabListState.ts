/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-stately/src/tabs/useTabListState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-stately@3.51.0), adapted for Vue live getters.
 */

import {toValue, watch, type MaybeRefOrGetter} from 'vue'
import type {Collection, Key} from '../collections/types'
import {
  useSingleSelectListState,
  type SingleSelectListProps,
  type SingleSelectListState,
} from '../list/useSingleSelectListState'

export interface TabListProps<T>
  extends Omit<
    SingleSelectListProps<T>,
    'disallowEmptySelection' | 'selectedKey' | 'defaultSelectedKey' | 'onSelectionChange'
  > {
  /**
   * Whether the TabList is disabled.
   * Shows that a selection exists, but is not available in that circumstance.
   */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /** The currently selected key in the collection (controlled). */
  selectedKey?: MaybeRefOrGetter<Key | null | undefined>
  /** The initial selected key in the collection (uncontrolled). */
  defaultSelectedKey?: MaybeRefOrGetter<Key | null | undefined>
  /** Handler that is called when the selection changes. */
  onSelectionChange?: (key: Key) => void
}

export interface TabListStateOptions<T> extends TabListProps<T> {}

export interface TabListState<T> extends SingleSelectListState<T> {
  /** Whether the tab list is disabled. */
  readonly isDisabled: boolean
}

/**
 * Provides state management for a Tabs component. Tabs include a TabList which tracks
 * which tab is currently selected and displays the content associated with that Tab in a TabPanel.
 */
export function useTabListState<T extends object>(props: TabListStateOptions<T>): TabListState<T> {
  const initialDefault =
    toValue(props.defaultSelectedKey as MaybeRefOrGetter<Key | null | undefined>) ??
    findDefaultSelectedKey(
      resolveCollection(props),
      new Set(toValue(props.disabledKeys as MaybeRefOrGetter<Iterable<Key> | undefined>) ?? []),
    ) ??
    undefined

  // Do not object-spread `props`: that would snapshot live getters such as
  // `selectedKey` / `nodes` / `disabledKeys` into plain values.
  const state = useSingleSelectListState<T>({
    get nodes() {
      return (props as any).nodes
    },
    get items() {
      return (props as any).items
    },
    get collection() {
      return (props as any).collection
    },
    get filter() {
      return (props as any).filter
    },
    get disabledKeys() {
      return props.disabledKeys
    },
    get selectedKey() {
      return toValue(props.selectedKey as MaybeRefOrGetter<Key | null | undefined>)
    },
    defaultSelectedKey: initialDefault,
    onSelectionChange: props.onSelectionChange
      ? (key) => {
          if (key != null) {
            props.onSelectionChange?.(key)
          }
        }
      : undefined,
    suppressTextValueWarning: true,
  })

  let lastSelectedKey: Key | null = state.selectedKey

  watch(
    () => ({
      selectedKey: state.selectedKey,
      collection: state.collection.value,
      isEmpty: state.selectionManager.isEmpty,
      focusedKey: state.selectionManager.focusedKey,
      isFocused: state.selectionManager.isFocused,
      controlledSelected: toValue(props.selectedKey as MaybeRefOrGetter<Key | null | undefined>),
      disabledKeys: state.disabledKeys.value,
    }),
    () => {
      const {selectionManager, collection, selectedKey: currentSelectedKey} = state
      let selectedKey = currentSelectedKey

      // Ensure a tab is always selected (in case no selected key was specified or if selected item was deleted from collection)
      if (
        toValue(props.selectedKey as MaybeRefOrGetter<Key | null | undefined>) == null &&
        (selectionManager.isEmpty || selectedKey == null || !collection.value.getItem(selectedKey))
      ) {
        selectedKey = findDefaultSelectedKey(collection.value, state.disabledKeys.value)
        if (selectedKey != null) {
          // directly set selection because replace/toggle selection won't consider disabled keys
          selectionManager.setSelectedKeys([selectedKey])
        }
      }

      // If the tablist doesn't have focus and the selected key changes or if there isn't a focused key yet, change focused key to the selected key if it exists.
      if (
        (selectedKey != null && selectionManager.focusedKey == null) ||
        (!selectionManager.isFocused && selectedKey !== lastSelectedKey)
      ) {
        selectionManager.setFocusedKey(selectedKey)
      }
      lastSelectedKey = selectedKey
    },
    {flush: 'sync', immediate: true},
  )

  // Do not object-spread `state`: that would snapshot live getters like
  // `selectedKey` / `selectedItem` into plain values.
  return {
    collection: state.collection,
    disabledKeys: state.disabledKeys,
    selectionManager: state.selectionManager,
    get selectedKey() {
      return state.selectedKey
    },
    setSelectedKey: state.setSelectedKey,
    get selectedItem() {
      return state.selectedItem
    },
    get isDisabled() {
      return !!toValue(props.isDisabled) || false
    },
  }
}

function resolveCollection<T>(props: TabListStateOptions<T>): Collection<T> | undefined {
  const provided = (props as any).collection as Collection<T> | (() => Collection<T>) | undefined
  if (provided) {
    return typeof provided === 'function' ? provided() : provided
  }
  return undefined
}

function findDefaultSelectedKey<T>(
  collection: Collection<T> | undefined,
  disabledKeys: Set<Key>,
): Key | null {
  let selectedKey: Key | null = null
  if (collection) {
    selectedKey = collection.getFirstKey()
    // loop over tabs until we find one that isn't disabled and select that
    while (
      selectedKey != null &&
      (disabledKeys.has(selectedKey) || collection.getItem(selectedKey)?.props?.isDisabled) &&
      selectedKey !== collection.getLastKey()
    ) {
      selectedKey = collection.getKeyAfter(selectedKey)
    }
    // if this check is true, then every item is disabled, it makes more sense to default to the first key than the last
    if (
      selectedKey != null &&
      (disabledKeys.has(selectedKey) || collection.getItem(selectedKey)?.props?.isDisabled) &&
      selectedKey === collection.getLastKey()
    ) {
      selectedKey = collection.getFirstKey()
    }
  }

  return selectedKey
}
