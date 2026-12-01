/*
 * Public surface of `vue-stately` `useTreeData`, aligned with
 * `react-stately@3.51.0`
 * (`packages/react-stately/exports/useTreeData.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Does not publicize `TreeNode` (use `TreeData<T>['items'][number]`).
 */

export {useTreeData} from '../src/data/useTreeData'
export type {TreeOptions, TreeData} from '../src/data/useTreeData'
