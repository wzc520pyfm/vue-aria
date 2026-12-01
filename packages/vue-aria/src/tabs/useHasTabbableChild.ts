/*
 * Copyright 2022 Adobe. All rights reserved.
 * This file is licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Port of `packages/react-aria/src/focus/useHasTabbableChild.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1). Private — not exported. Uses shared getFocusableTreeWalker
 * without changing useFocusScope or Toolbar's private walker.
 */

import {onBeforeUnmount, ref, watchEffect, type Ref} from 'vue'
import {getFocusableTreeWalker} from '../focus/useFocusScope'

interface AriaHasTabbableChildOptions {
  isDisabled?: boolean | (() => boolean)
}

/**
 * Returns whether an element has a tabbable child, and updates as children change.
 *
 * @private
 */
export function useHasTabbableChild(
  elRef: Ref<Element | null>,
  options?: AriaHasTabbableChildOptions,
): Ref<boolean> {
  const hasTabbableChild = ref(false)

  watchEffect((onCleanup) => {
    const isDisabled = typeof options?.isDisabled === 'function'
      ? options.isDisabled()
      : options?.isDisabled
    const root = elRef.value
    if (!root || isDisabled) {
      hasTabbableChild.value = false
      return
    }

    const update = () => {
      if (!elRef.value) {
        hasTabbableChild.value = false
        return
      }
      // Shared walker ignores opts.tabbable and still returns native controls
      // with tabindex="-1" (matched via tag selectors). Filter here so the
      // panel only drops its own tab stop when a sequential-focus child exists.
      const walker = getFocusableTreeWalker(elRef.value as HTMLElement, {
        tabbable: true,
        accept: (node) => node.tabIndex >= 0,
      })
      hasTabbableChild.value = !!walker.nextNode()
    }

    update()

    const observer = new MutationObserver(update)
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      // HTML attribute names are lowercase; include camelCase too for safety.
      attributeFilter: ['tabindex', 'tabIndex', 'disabled'],
    })

    onCleanup(() => {
      observer.disconnect()
    })
  })

  onBeforeUnmount(() => {
    hasTabbableChild.value = false
  })

  return hasTabbableChild
}
