/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-aria/src/tabs/useTab.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1). Selectable-item behavior is inlined (not exported as
 * useSelectableItem). RouterProvider / client navigate is deferred; native
 * `<a href>` attributes are preserved.
 */

import {computed, toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import type {Key} from 'vue-stately/useListState'
import type {TabListState} from 'vue-stately/useTabListState'
import {usePress, type PressEvent, type PressEvents} from '../interactions/press'
import {useFocus} from '../interactions/useFocus'
import {useFocusVisible} from '../interactions/focusVisible'
import {mergeProps} from '../utils/mergeProps'
import {generateId} from './utils'

export interface AriaTabProps extends PressEvents {
  /** The key of the tab. */
  key: MaybeRefOrGetter<Key>
  /** Whether the tab should be disabled. */
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  /** Whether the tab selection should occur on press up instead of press down. */
  shouldSelectOnPressUp?: MaybeRefOrGetter<boolean | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
}

export interface TabAria {
  /** Props for the tab element. */
  tabProps: Record<string, any>
  /** Whether the tab is currently selected. */
  isSelected: import('vue').ComputedRef<boolean>
  /** Whether the tab is disabled. */
  isDisabled: import('vue').ComputedRef<boolean>
  /** Whether the tab is currently in a pressed state. */
  isPressed: import('vue').ComputedRef<boolean>
  /** Whether the tab is focused. */
  isFocused: import('vue').ComputedRef<boolean>
  /** Whether the tab is keyboard focus-visible. */
  isFocusVisible: import('vue').ComputedRef<boolean>
}

/**
 * Provides the behavior and accessibility implementation for a tab.
 * When selected, the associated tab panel is shown.
 */
export function useTab<T>(
  props: AriaTabProps,
  state: TabListState<T>,
  ref: Ref<HTMLElement | null>,
): TabAria {
  const key = computed(() => toValue(props.key) as Key)
  const manager = state.selectionManager

  const isSelected = computed(() => key.value === state.selectedKey)
  const item = computed(() => state.collection.value.getItem(key.value))

  const isDisabled = computed(
    () =>
      !!toValue(props.isDisabled) ||
      state.isDisabled ||
      manager.isDisabled(key.value),
  )

  const shouldSelectOnPressUp = computed(() => {
    const explicit = toValue(props.shouldSelectOnPressUp)
    if (explicit != null) return !!explicit
    // Link tabs should behave like native anchors (navigate on press up).
    return item.value?.props?.href != null
  })

  const onSelect = () => {
    if (isDisabled.value || !manager.canSelectItem(key.value)) return
    // Without RouterProvider, native <a href> handles navigation. Selection still updates.
    if (manager.selectionMode === 'single') {
      if (manager.isSelected(key.value) && !manager.disallowEmptySelection) {
        manager.toggleSelection(key.value)
      } else {
        manager.replaceSelection(key.value)
      }
    } else {
      manager.select(key.value)
    }
  }

  const {pressProps, isPressed} = usePress({
    isDisabled,
    onPressStart: (e: PressEvent) => {
      props.onPressStart?.(e)
      if (e.pointerType === 'keyboard') {
        onSelect()
      } else if (e.pointerType === 'mouse' && !shouldSelectOnPressUp.value) {
        // Official useSelectableItem: select on mouse down when not press-up.
        onSelect()
      } else if (e.pointerType !== 'virtual') {
        manager.setFocusedKey(key.value)
      }
    },
    onPress: (e: PressEvent) => {
      props.onPress?.(e)
      if (e.pointerType === 'keyboard') return
      if (e.pointerType === 'touch' || e.pointerType === 'pen' || e.pointerType === 'virtual') {
        onSelect()
      }
      // Mouse selection already handled on pressStart (press-down) or pressUp.
    },
    onPressUp: (e: PressEvent) => {
      props.onPressUp?.(e)
      if (e.pointerType === 'mouse' && shouldSelectOnPressUp.value) {
        onSelect()
      }
    },
    onPressEnd: (e: PressEvent) => {
      props.onPressEnd?.(e)
    },
    onPressChange: (pressed: boolean) => {
      props.onPressChange?.(pressed)
    },
  })

  const focusVisible = useFocusVisible({isDisabled})
  const {focusProps} = useFocus({
    isDisabled,
    onFocus: (e) => {
      if (e.target === ref.value) {
        manager.setFocusedKey(key.value)
        if (!manager.isFocused) manager.setFocused(true)
      }
      focusVisible.focusProps.onFocus(e)
    },
    onBlur: (e) => {
      focusVisible.focusProps.onBlur(e)
    },
  })

  const isFocused = computed(
    () => manager.isFocused && manager.focusedKey === key.value,
  )
  const isFocusVisible = computed(
    () => isFocused.value && focusVisible.isFocusVisible.value,
  )

  const tabId = computed(() => generateId(state, key.value, 'tab'))
  const tabPanelId = computed(() => generateId(state, key.value, 'tabpanel'))
  const tabIndex = computed(() => {
    if (isDisabled.value) return undefined
    return key.value === manager.focusedKey ? 0 : -1
  })

  // Link DOM attributes from the collection item (native <a>, not RouterProvider).
  const linkProps = computed(() => {
    const p = item.value?.props
    if (!p?.href) return {}
    const out: Record<string, any> = {href: p.href}
    for (const name of ['hrefLang', 'hreflang', 'target', 'rel', 'download', 'ping', 'referrerPolicy', 'referrerpolicy']) {
      if (p[name] != null) out[name] = p[name]
    }
    return out
  })

  const tabProps: Record<string, any> = mergeProps(pressProps, focusProps, {
    role: 'tab',
  })
  Object.defineProperties(tabProps, {
    id: {get: () => tabId.value, enumerable: true, configurable: true},
    'aria-selected': {get: () => isSelected.value, enumerable: true, configurable: true},
    'aria-disabled': {get: () => (isDisabled.value ? true : undefined), enumerable: true, configurable: true},
    'aria-controls': {get: () => (isSelected.value ? tabPanelId.value : undefined), enumerable: true, configurable: true},
    'aria-label': {get: () => toValue(props['aria-label']), enumerable: true, configurable: true},
    'aria-labelledby': {get: () => toValue(props['aria-labelledby']), enumerable: true, configurable: true},
    'aria-describedby': {get: () => toValue(props['aria-describedby']), enumerable: true, configurable: true},
    'aria-details': {get: () => toValue(props['aria-details']), enumerable: true, configurable: true},
    tabIndex: {get: () => tabIndex.value, enumerable: true, configurable: true},
    // data-key helps useTabList find the DOM node for focus moves
    'data-key': {get: () => String(key.value), enumerable: true, configurable: true},
  })
  // Merge link attrs as live getters
  for (const name of ['href', 'target', 'rel', 'download', 'ping', 'hrefLang', 'hreflang', 'referrerPolicy', 'referrerpolicy']) {
    Object.defineProperty(tabProps, name, {
      configurable: true,
      enumerable: true,
      get: () => linkProps.value[name],
    })
  }

  return {
    tabProps,
    isSelected,
    isDisabled,
    isPressed,
    isFocused,
    isFocusVisible,
  }
}
