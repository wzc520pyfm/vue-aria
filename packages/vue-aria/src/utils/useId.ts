import {onMounted, ref, watch, type Ref} from 'vue'

let increment = 0

/**
 * Stable unique id for a11y associations (aria-labelledby, aria-controls, …).
 * Minimal stand-in for official `useId` — no SSR prefixing in this batch.
 */
export function useId(prefix = 'vue-aria'): Ref<string> {
  return ref(`${prefix}-${++increment}`)
}

/**
 * Used to generate an id, and after render, check if that id is rendered so we know
 * if we can use it in places such as labelledby.
 *
 * Vue port of official `useSlotId` (react-aria@3.53.1). The resolved id is the
 * generated id on first paint, then re-resolved after layout: if no element with
 * that id exists in the DOM, the resolved id becomes `undefined`.
 */
export function useSlotId(initialId: Ref<string>, deps: ReadonlyArray<any> = []): Ref<string | undefined> {
  const resolved = ref<string | undefined>(initialId.value)
  const update = () => {
    const id = initialId.value
    resolved.value = typeof document !== 'undefined' && document.getElementById(id) ? id : undefined
  }
  // Optimistically expose the id when deps change so the slot element can
  // render it in the same update cycle; the post-flush pass then verifies.
  watch([initialId, ...deps], () => {
    resolved.value = initialId.value
  }, {flush: 'sync'})
  onMounted(update)
  watch([initialId, ...deps], update, {flush: 'post'})
  return resolved
}
