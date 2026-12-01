/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-stately/src/list/useSingleSelectListState.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-stately@3.51.0), adapted for Vue live getters.
 */

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue'
import type {CollectionNode, Key} from '../collections/types'
import {useControlledState} from '../utils/useControlledState'
import {useListState, type UseListStateProps} from './useListState'
import type {ListState, Selection} from '../selection/types'

export interface SingleSelectListProps<T>
  extends Omit<UseListStateProps<T>, 'selectionMode' | 'disallowEmptySelection' | 'selectedKeys' | 'defaultSelectedKeys' | 'onSelectionChange'> {
  /** The currently selected key in the collection (controlled). */
  selectedKey?: MaybeRefOrGetter<Key | null | undefined>
  /** The initial selected key in the collection (uncontrolled). */
  defaultSelectedKey?: MaybeRefOrGetter<Key | null | undefined>
  /** Handler that is called when the selection changes. */
  onSelectionChange?: (key: Key | null) => void
  /** @private */
  suppressTextValueWarning?: boolean
}

export interface SingleSelectListState<T> extends ListState<T> {
  /** The key for the currently selected item. */
  readonly selectedKey: Key | null
  /** Sets the selected key. */
  setSelectedKey: (key: Key | null) => void
  /** The value of the currently selected item. */
  readonly selectedItem: CollectionNode<T> | null
}

/**
 * Provides state management for list-like components with single selection.
 * Handles building a collection of items from props, and manages selection state.
 */
export function useSingleSelectListState<T extends object>(
  props: SingleSelectListProps<T>,
): SingleSelectListState<T> {
  const [selectedKey, setSelectedKey] = useControlledState<Key | null>(
    () => toValue(props.selectedKey as MaybeRefOrGetter<Key | null | undefined>),
    () => toValue(props.defaultSelectedKey as MaybeRefOrGetter<Key | null | undefined>) ?? null,
    props.onSelectionChange,
  )

  const selectedKeys = computed(() => (selectedKey.value != null ? [selectedKey.value] : []))

  // Do not object-spread `props`: that would snapshot live getters (nodes /
  // disabledKeys / items / …) into plain values for the rest of the lifetime.
  const listProps: UseListStateProps<T> = {
    get nodes() {
      return (props as UseListStateProps<T>).nodes
    },
    get items() {
      return (props as UseListStateProps<T>).items
    },
    get collection() {
      return (props as any).collection
    },
    get filter() {
      return (props as UseListStateProps<T>).filter
    },
    get disabledKeys() {
      return props.disabledKeys
    },
    get selectionBehavior() {
      return (props as any).selectionBehavior
    },
    get disabledBehavior() {
      return (props as any).disabledBehavior
    },
    get layoutDelegate() {
      return (props as any).layoutDelegate
    },
    selectionMode: 'single',
    disallowEmptySelection: true,
    allowDuplicateSelectionEvents: true,
    selectedKeys: selectedKeys as unknown as UseListStateProps<T>['selectedKeys'],
    onSelectionChange: (keys: Selection) => {
      if (keys === 'all') return
      const key = (keys as Set<Key>).values().next().value ?? null

      // Always fire onSelectionChange, even if the key is the same
      // as the current key (useControlledState does not).
      if (key === selectedKey.value && props.onSelectionChange) {
        props.onSelectionChange(key)
      }

      setSelectedKey(key)
    },
  }

  const {collection, disabledKeys, selectionManager} = useListState(listProps)

  const selectedItem = computed(() =>
    selectedKey.value != null ? collection.value.getItem(selectedKey.value) : null,
  ) as ComputedRef<CollectionNode<T> | null>

  return {
    collection,
    disabledKeys,
    selectionManager,
    get selectedKey() {
      return selectedKey.value
    },
    setSelectedKey,
    get selectedItem() {
      return selectedItem.value
    },
  }
}
