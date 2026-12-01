/*
 * Port of `react-stately@3.51.0` `useColor`
 * (`packages/react-stately/src/color/useColor.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Parses a live prop value into a Color via computed/toValue.
 */

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue'
import type {Color} from './types'
import {parseColor} from './Color'

/**
 * Parses a string or Color prop into a Color. Invalid strings become `undefined`.
 * Reads through `toValue` so controlled props stay live.
 */
export function useColor(
  value: MaybeRefOrGetter<string | Color | null | undefined> | undefined,
): ComputedRef<Color | null | undefined> {
  return computed(() => {
    const v = toValue(value)
    if (typeof v === 'string') {
      try {
        return parseColor(v)
      } catch {
        return undefined
      }
    }
    return v
  })
}
