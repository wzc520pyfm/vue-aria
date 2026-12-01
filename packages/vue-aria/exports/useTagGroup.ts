/*
 * Public surface for `vue-aria/useTagGroup`, aligned with
 * `packages/react-aria/exports/useTagGroup.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1).
 *
 * Private helpers (`hookData`, `useDescription`, `useFocusable`,
 * `useInteractionModality`, `openSyntheticLink`) stay private. There is no
 * separate `vue-aria/useTag` subpath.
 */

export {useTagGroup} from '../src/tag/useTagGroup'
export {useTag} from '../src/tag/useTag'

export type {TagGroupAria, AriaTagGroupProps, AriaTagGroupOptions} from '../src/tag/useTagGroup'
export type {AriaTagProps, TagAria} from '../src/tag/useTag'
