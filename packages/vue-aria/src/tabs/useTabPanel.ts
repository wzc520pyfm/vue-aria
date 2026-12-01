/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-aria/src/tabs/useTabPanel.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1).
 */

import {toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import type {Key} from 'vue-stately/useListState'
import type {TabListState} from 'vue-stately/useTabListState'
import {mergeProps} from '../utils/mergeProps'
import {generateId} from './utils'
import {useHasTabbableChild} from './useHasTabbableChild'

export interface AriaTabPanelProps {
  /** The unique id of the tab. */
  id?: MaybeRefOrGetter<Key | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  'aria-labelledby'?: MaybeRefOrGetter<string | undefined>
  'aria-describedby'?: MaybeRefOrGetter<string | undefined>
  'aria-details'?: MaybeRefOrGetter<string | undefined>
}

export interface TabPanelAria {
  /** Props for the tab panel element. */
  tabPanelProps: Record<string, any>
}

/**
 * Provides the behavior and accessibility implementation for a tab panel. A tab panel is a
 * container for the contents of a tab, and is shown when the tab is selected.
 */
export function useTabPanel<T>(
  props: AriaTabPanelProps,
  state: TabListState<T> | null,
  ref: Ref<Element | null>,
): TabPanelAria {
  // The tabpanel should have tabIndex=0 when there are no tabbable elements within it.
  // Otherwise, tabbing from the focused tab should go directly to the first tabbable element
  // within the tabpanel.
  const hasTabbableChild = useHasTabbableChild(ref)

  const id = () =>
    generateId(state, toValue(props.id) ?? state?.selectedKey ?? null, 'tabpanel')
  const labelledBy = () => generateId(state, state?.selectedKey ?? null, 'tab')

  const tabPanelProps: Record<string, any> = mergeProps({
    role: 'tabpanel',
  })
  Object.defineProperties(tabPanelProps, {
    id: {get: () => id(), enumerable: true, configurable: true},
    'aria-labelledby': {
      get() {
        const local = toValue(props['aria-labelledby'])
        const generated = labelledBy()
        const label = toValue(props['aria-label'])
        // Official useLabels merges aria-label + aria-labelledby when both exist.
        if (label && (local || generated)) {
          const ids = new Set([id(), ...String(local || generated).split(/\s+/).filter(Boolean)])
          return [...ids].join(' ')
        }
        return local || generated || undefined
      },
      enumerable: true,
      configurable: true,
    },
    'aria-label': {get: () => toValue(props['aria-label']), enumerable: true, configurable: true},
    'aria-describedby': {
      get: () => toValue(props['aria-describedby']),
      enumerable: true,
      configurable: true,
    },
    'aria-details': {
      get: () => toValue(props['aria-details']),
      enumerable: true,
      configurable: true,
    },
    tabIndex: {
      get: () => (hasTabbableChild.value ? undefined : 0),
      enumerable: true,
      configurable: true,
    },
  })

  return {tabPanelProps}
}
