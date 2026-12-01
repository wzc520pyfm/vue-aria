/**
 * Cross-bundle context tokens for GridList.
 * Use `Symbol.for` so the package root and `vue-aria-components/GridList`
 * subpath share one identity when `splitting: false` would otherwise inline
 * distinct Symbols.
 */

import type {InjectionKey} from 'vue'

export const GridListContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.GridListContext',
)

export const GridListHeaderContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.GridListHeaderContext',
)

/** Internal heading/rowheader props for GridListHeader. */
export const GridListHeaderInnerContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.GridListHeaderInnerContext',
)
