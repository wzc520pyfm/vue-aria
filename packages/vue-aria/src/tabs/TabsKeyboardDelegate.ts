/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-aria/src/tabs/TabsKeyboardDelegate.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1). Private — not exported.
 */

import type {Collection, Key} from 'vue-stately/useListState'
import type {Orientation} from '../slider/useSlider'

type Direction = 'ltr' | 'rtl'

export class TabsKeyboardDelegate<T> {
  private collection: Collection<T> | (() => Collection<T>)
  private flipDirection: boolean
  private disabledKeys: Set<Key> | (() => Set<Key>)
  private tabDirection: boolean

  constructor(
    collection: Collection<T> | (() => Collection<T>),
    direction: Direction,
    orientation: Orientation,
    disabledKeys: Set<Key> | (() => Set<Key>) = new Set(),
  ) {
    this.collection = collection
    // getKeyLeftOf/getKeyRightOf follow the locale's text direction regardless of orientation,
    // so ArrowLeft always moves to the next tab in RTL. getKeyAbove/getKeyBelow are never flipped.
    this.flipDirection = direction === 'rtl'
    this.disabledKeys = disabledKeys
    this.tabDirection = orientation === 'horizontal'
  }

  private get coll(): Collection<T> {
    return typeof this.collection === 'function' ? this.collection() : this.collection
  }

  private get disabled(): Set<Key> {
    return typeof this.disabledKeys === 'function' ? this.disabledKeys() : this.disabledKeys
  }

  getKeyLeftOf(key: Key): Key | null {
    if (this.flipDirection) {
      return this.getNextKey(key)
    }
    return this.getPreviousKey(key)
  }

  getKeyRightOf(key: Key): Key | null {
    if (this.flipDirection) {
      return this.getPreviousKey(key)
    }
    return this.getNextKey(key)
  }

  private isDisabled(key: Key) {
    return this.disabled.has(key) || !!this.coll.getItem(key)?.props?.isDisabled
  }

  getFirstKey(): Key | null {
    let key = this.coll.getFirstKey()
    if (key != null && this.isDisabled(key)) {
      key = this.getNextKey(key)
    }
    return key
  }

  getLastKey(): Key | null {
    let key = this.coll.getLastKey()
    if (key != null && this.isDisabled(key)) {
      key = this.getPreviousKey(key)
    }
    return key
  }

  getKeyAbove(key: Key): Key | null {
    if (this.tabDirection) {
      return null
    }
    return this.getPreviousKey(key)
  }

  getKeyBelow(key: Key): Key | null {
    if (this.tabDirection) {
      return null
    }
    return this.getNextKey(key)
  }

  getNextKey(startKey: Key): Key | null {
    let key: Key | null = startKey
    do {
      key = this.coll.getKeyAfter(key)
      if (key == null) {
        key = this.coll.getFirstKey()
      }
    } while (key != null && this.isDisabled(key) && key !== startKey)
    return key
  }

  getPreviousKey(startKey: Key): Key | null {
    let key: Key | null = startKey
    do {
      key = this.coll.getKeyBefore(key)
      if (key == null) {
        key = this.coll.getLastKey()
      }
    } while (key != null && this.isDisabled(key) && key !== startKey)
    return key
  }
}
