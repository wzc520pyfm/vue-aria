/*
 * Isolated `ignoreFocusEvent` flag from
 * `packages/react-aria/src/interactions/utils.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 * Private — do not port the rest of official interactions/utils.ts.
 */

/** When true, global focus-visible listeners ignore focus / window-blur events. */
export let ignoreFocusEvent = false
