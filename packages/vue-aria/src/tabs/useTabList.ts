/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-aria/src/tabs/useTabList.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1), adapted for Vue. Collection keyboard handling is
 * inlined from official useSelectableCollection (not exported).
 */

import {computed, toValue, watch, type MaybeRefOrGetter, type Ref} from 'vue'
import type {Key} from 'vue-stately/useListState'
import type {TabListProps, TabListState} from 'vue-stately/useTabListState'
import {useLocale} from '../i18n/I18nProvider'
import {useLabel} from '../label/useLabel'
import {useId} from '../utils/useId'
import {mergeProps} from '../utils/mergeProps'
import {useTypeSelect} from '../listbox/useTypeSelect'
import type {Orientation} from '../slider/useSlider'
import {TabsKeyboardDelegate} from './TabsKeyboardDelegate'
import {setTabsId} from './utils'

export interface AriaTabListProps<T> extends TabListProps<T> {
  /**
   * Whether tabs are activated automatically on focus or manually.
   * @default 'automatic'
   */
  keyboardActivation?: MaybeRefOrGetter<'automatic' | 'manual' | undefined>
  /**
   * The orientation of the tabs.
   * @default 'horizontal'
   */
  orientation?: MaybeRefOrGetter<Orientation | undefined>
  id?: MaybeRefOrGetter<string | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
  label?: MaybeRefOrGetter<string | undefined>
}

export interface AriaTabListOptions<T> extends AriaTabListProps<T> {}

export interface TabListAria {
  /** Props for the tablist container. */
  tabListProps: Record<string, any>
}

function escapeAttrSelector(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value)
  }
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function focusItemElement(listRef: Ref<HTMLElement | null>, key: Key | null) {
  if (key == null || !listRef.value) return
  const el = listRef.value.querySelector(
    `[data-key="${escapeAttrSelector(String(key))}"]`,
  ) as HTMLElement | null
  if (el && document.activeElement !== el) {
    el.focus?.()
  }
}

/**
 * Provides the behavior and accessibility implementation for a tab list.
 * Tabs organize content into multiple sections and allow users to navigate between them.
 */
export function useTabList<T>(
  props: AriaTabListOptions<T>,
  state: TabListState<T>,
  listRef: Ref<HTMLElement | null>,
): TabListAria {
  const orientation = computed(() => (toValue(props.orientation) ?? 'horizontal') as Orientation)
  const keyboardActivation = computed(() => toValue(props.keyboardActivation) ?? 'automatic')
  const selectOnFocus = computed(() => keyboardActivation.value === 'automatic')
  const locale = useLocale()

  const delegate = computed(
    () =>
      new TabsKeyboardDelegate(
        () => state.collection.value,
        locale.direction,
        orientation.value,
        () => state.disabledKeys.value,
      ),
  )

  const {typeSelectProps} = useTypeSelect({
    keyboardDelegate: {
      getKeyForSearch: undefined,
      getFirstKey: () => delegate.value.getFirstKey(),
      getNextKey: (key: Key) => delegate.value.getNextKey(key),
    },
    selectionManager: state.selectionManager as any,
    onTypeSelect: (key) => {
      state.selectionManager.setFocusedKey(key)
      if (selectOnFocus.value) state.selectionManager.replaceSelection(key)
      focusItemElement(listRef, key)
    },
  })

  const navigateToKey = (key: Key | null) => {
    if (key == null) return
    state.selectionManager.setFocusedKey(key)
    if (selectOnFocus.value) {
      state.selectionManager.replaceSelection(key)
    }
    focusItemElement(listRef, key)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    typeSelectProps.onKeyDownCapture?.(e)
    if (e.defaultPrevented) return
    typeSelectProps.onKeyDown?.(e)
    if (e.defaultPrevented) return

    const manager = state.selectionManager
    const d = delegate.value
    const focusedKey = manager.focusedKey

    switch (e.key) {
      case 'ArrowLeft': {
        e.preventDefault()
        const next =
          focusedKey != null ? d.getKeyLeftOf(focusedKey) : d.getFirstKey()
        navigateToKey(next)
        break
      }
      case 'ArrowRight': {
        e.preventDefault()
        const next =
          focusedKey != null ? d.getKeyRightOf(focusedKey) : d.getFirstKey()
        navigateToKey(next)
        break
      }
      case 'ArrowUp': {
        if (!d.getKeyAbove) break
        const next =
          focusedKey != null ? d.getKeyAbove(focusedKey) : d.getFirstKey()
        if (next != null) {
          e.preventDefault()
          navigateToKey(next)
        }
        break
      }
      case 'ArrowDown': {
        if (!d.getKeyBelow) break
        const next =
          focusedKey != null ? d.getKeyBelow(focusedKey) : d.getFirstKey()
        if (next != null) {
          e.preventDefault()
          navigateToKey(next)
        }
        break
      }
      case 'Home': {
        e.preventDefault()
        navigateToKey(d.getFirstKey())
        break
      }
      case 'End': {
        e.preventDefault()
        navigateToKey(d.getLastKey())
        break
      }
    }
  }

  const onFocus = (e: FocusEvent) => {
    if (!state.selectionManager.isFocused) {
      state.selectionManager.setFocused(true)
    }
    // If focus landed on the tablist itself (not a tab), move to the focused/selected tab.
    if (listRef.value && e.target === listRef.value) {
      const key =
        state.selectionManager.focusedKey ??
        state.selectedKey ??
        delegate.value.getFirstKey()
      if (key != null) {
        state.selectionManager.setFocusedKey(key)
        focusItemElement(listRef, key)
      }
    }
  }

  // Native `blur` does not bubble; Vue installs a native listener for `onBlur`.
  // Use focusout so leaving a descendant tab clears selectionManager.isFocused.
  const onFocusOut = (e: FocusEvent) => {
    if (
      listRef.value &&
      !(e.relatedTarget instanceof Node && listRef.value.contains(e.relatedTarget))
    ) {
      state.selectionManager.setFocused(false)
    }
  }

  // Keep DOM focus in sync when focusedKey changes from elsewhere (e.g. selection sync).
  watch(
    () => state.selectionManager.focusedKey,
    (key) => {
      if (state.selectionManager.isFocused) {
        focusItemElement(listRef, key)
      }
    },
  )

  const tabsId = useId()
  watch(
    tabsId,
    (id) => {
      setTabsId(state, id)
    },
    {immediate: true},
  )

  const {fieldProps} = useLabel({
    id: () => tabsId.value,
    label: () => toValue(props.label) as any,
    'aria-label': () => toValue(props['aria-label']) as any,
    'aria-labelledby': () => toValue(props['aria-labelledby']) as any,
    labelElementType: 'span',
  })

  const collectionProps: Record<string, any> = {
    onKeyDown,
    onKeydown: onKeyDown,
    onFocus,
    onFocusout: onFocusOut,
    onFocusOut,
  }

  // Install label / orientation getters after mergeProps. mergeProps evaluates
  // getters when checking `=== undefined` and would drop initially-absent ARIA.
  const tabListProps = mergeProps(collectionProps, {
    role: 'tablist',
  })
  Object.defineProperties(tabListProps, {
    id: {
      configurable: true,
      enumerable: true,
      get: () => tabsId.value,
    },
    'aria-label': {
      configurable: true,
      enumerable: true,
      get: () =>
        fieldProps.value['aria-label'] ??
        toValue(props['aria-label']) ??
        toValue(props.label),
    },
    'aria-labelledby': {
      configurable: true,
      enumerable: true,
      get: () => fieldProps.value['aria-labelledby'],
    },
    'aria-describedby': {
      configurable: true,
      enumerable: true,
      get: () => toValue(props['aria-describedby']),
    },
    'aria-details': {
      configurable: true,
      enumerable: true,
      get: () => toValue(props['aria-details']),
    },
    'aria-orientation': {
      configurable: true,
      enumerable: true,
      get: () => orientation.value,
    },
    // Focusable targets are the Tabs (roving tabIndex), not the tablist itself.
    tabIndex: {
      configurable: true,
      enumerable: true,
      get: () => undefined,
    },
  })

  return {tabListProps}
}
