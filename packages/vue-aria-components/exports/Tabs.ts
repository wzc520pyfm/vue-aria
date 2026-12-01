/**
 * Public surface of `vue-aria-components/Tabs`, aligned with
 * `packages/react-aria-components/exports/Tabs.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria-components@1.22.1).
 *
 * Official this subpath also exports `SelectionIndicator` and
 * `SelectionIndicatorProps`. Those are intentionally omitted in this slice —
 * do not ship a fake non-animated stand-in. `DEFAULT_SLOT` is a root export
 * only; this subpath does not re-export another copy.
 */

export {
  Tabs,
  TabList,
  TabPanels,
  TabPanel,
  Tab,
  TabsContext,
  TabListStateContext,
} from '../src/Tabs'
export type {
  TabListProps,
  TabListRenderProps,
  TabPanelsProps,
  TabPanelProps,
  TabPanelRenderProps,
  TabProps,
  TabsProps,
  TabRenderProps,
  TabsRenderProps,
} from '../src/Tabs'
export type {Key} from 'vue-stately/useListState'
export type {TabListState} from 'vue-stately/useTabListState'
