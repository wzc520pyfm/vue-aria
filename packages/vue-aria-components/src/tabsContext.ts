/**
 * Cross-bundle context tokens for Tabs.
 * Use `Symbol.for` so the package root and `vue-aria-components/Tabs` subpath
 * share one identity when `splitting: false` would otherwise inline distinct Symbols.
 */

import type {InjectionKey} from 'vue'
import type {TabListState} from 'vue-stately/useTabListState'

export const TabsContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.TabsContext',
)

export const TabListStateContextKey: InjectionKey<TabListState<any> | null> = Symbol.for(
  'vue-aria-components.TabListStateContext',
)
