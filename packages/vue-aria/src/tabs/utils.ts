/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-aria/src/tabs/utils.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1). Private — not exported.
 */

import {toRaw} from 'vue'
import type {Key} from 'vue-stately/useListState'
import type {TabListState} from 'vue-stately/useTabListState'

export const tabsIds: WeakMap<object, string> = new WeakMap<object, string>()

function stateIdentity<T>(state: TabListState<T> | null | undefined): object | null {
  if (state == null) return null
  // Tracked reactive read first, then toRaw for WeakMap object identity.
  void (state as any).selectedKey
  return toRaw(state as object)
}

export function setTabsId<T>(state: TabListState<T>, id: string): void {
  const identity = stateIdentity(state)
  if (identity) tabsIds.set(identity, id)
}

export function generateId<T>(
  state: TabListState<T> | null | undefined,
  key: Key | null | undefined,
  role: string,
): string {
  if (!state) {
    // this case should only happen in the first render before the tabs are registered
    return ''
  }
  let normalized: Key | null | undefined = key
  if (typeof normalized === 'string') {
    normalized = normalized.replace(/\s+/g, '')
  }

  const identity = stateIdentity(state)
  const baseId = identity ? tabsIds.get(identity) : undefined
  if ((globalThis as any)?.process?.env?.NODE_ENV !== 'production' && !baseId) {
    console.error(
      'There is no tab id, please check if you have rendered the tab panel before the tab list.',
    )
  }
  return `${baseId}-${role}-${normalized}`
}
