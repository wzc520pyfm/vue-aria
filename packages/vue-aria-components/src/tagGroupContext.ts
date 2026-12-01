import type {InjectionKey, Ref} from 'vue'

export const TagGroupContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.TagGroupContext',
)

export const TagListContextKey: InjectionKey<Record<string, any> | null> = Symbol.for(
  'vue-aria-components.TagListContext',
)

export type {Ref}
