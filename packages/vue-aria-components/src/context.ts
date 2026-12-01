import type {ListState} from 'vue-stately/useListState'
import type {Key} from 'vue-stately/useListState'
import type {InjectionKey, Ref} from 'vue'
import type {OverlayTriggerState} from 'vue-stately/useOverlayTriggerState'
import type {TooltipTriggerState} from 'vue-stately/useTooltipTriggerState'
import type {TitlePropsEl} from 'vue-aria/useDialog'
import type {PlacementAxis} from 'vue-aria/usePopover'

export const OverlayTriggerStateKey: InjectionKey<OverlayTriggerState> = Symbol('OverlayTriggerState')
export const TriggerRefKey: InjectionKey<Ref<Element | null>> = Symbol('TriggerRef')
export const OverlayTriggerButtonKey: InjectionKey<{
  onPress?: () => void
  'aria-expanded'?: boolean
  'aria-haspopup'?: boolean | string
  'aria-controls'?: string
}> = Symbol('OverlayTriggerButton')
export const DialogOverlayPropsKey: InjectionKey<{id?: string; 'aria-labelledby'?: string}> = Symbol('DialogOverlayProps')

export interface DialogTitleContext extends TitlePropsEl {
  hasTitle: {value: boolean}
  registeredId: {value: string | undefined}
  registerTitle: (id: string) => () => void
}
export const DialogTitlePropsKey: InjectionKey<DialogTitleContext> = Symbol('DialogTitleProps')
export const ButtonCloseKey: InjectionKey<() => void> = Symbol('ButtonClose')
export const InModalKey: InjectionKey<boolean> = Symbol('InModal')
export interface PopoverContextValue {
  triggerRef: Ref<Element | null>
  /**
   * Optional separate ref for focus restoration when the popover closes. The
   * positioning ref (`triggerRef`) and the restore ref are split so a trigger
   * that is not focusable (e.g. the DatePicker's `role=group` div) can still
   * restore focus to a real trigger (e.g. the calendar button).
   */
  restoreRef?: Ref<Element | null>
  id?: string
  'aria-labelledby'?: string
  trigger?: string
  placement?: string
  offset?: number
  scrollRef?: Ref<HTMLElement | null>
  isNonModal?: boolean
  shouldCloseOnInteractOutside?: (element: Element) => boolean
  /** Contexts to clear for anything composed inside the popover (e.g. trigger contexts). */
  clearContexts?: InjectionKey<any>[]
}
export const PopoverContextKey: InjectionKey<PopoverContextValue> = Symbol('PopoverContext')
export const OverlayArrowContextKey: InjectionKey<{placement: Ref<PlacementAxis | undefined>}> = Symbol('OverlayArrow')
export const TooltipTriggerStateKey: InjectionKey<TooltipTriggerState> = Symbol('TooltipTriggerState')
export const TooltipContextKey: InjectionKey<{id?: string; triggerRef: Ref<Element | null>}> = Symbol('TooltipContext')

export const OVERLAY_COMPONENT_NAMES = new Set(['Modal', 'ModalOverlay', 'Popover', 'Dialog', 'Tooltip', 'OverlayArrow'])

// Collections
export const ListBoxContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('ListBoxContext')
// Symbol.for so root / ListBox / GridList / Select entry bundles share one identity
// (plain Symbol() is inlined per entry when tsup does not split shared chunks).
export const ListStateContextKey: InjectionKey<ListState<unknown> | null> = Symbol.for(
  'vue-aria-components.ListStateContext',
)
export const CollectionContextKey: InjectionKey<{items: import('vue').ComputedRef<unknown[] | undefined>; dependencies: import('vue').ComputedRef<unknown[]>} | undefined> = Symbol('CollectionContext')
export const ListBoxSectionContextKey: InjectionKey<{key: Key | null} | undefined> = Symbol('ListBoxSectionContext')
export const HeaderContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('HeaderContext')
export interface ListBoxItemContextValue {
  labelProps?: {id?: string}
  descriptionProps?: {id?: string}
}
export const ListBoxItemContextKey: InjectionKey<ListBoxItemContextValue | null> = Symbol('ListBoxItemContext')
// Symbol.for so root / TagGroup / Text entry bundles share one identity
// (plain Symbol() is inlined per entry when tsup does not split shared chunks).
export const TextContextKey: InjectionKey<{slots?: Record<string, {id?: string}>} | undefined> = Symbol.for(
  'vue-aria-components.TextContext',
)


import type {RootMenuTriggerState} from 'vue-stately/useMenuTriggerState'

export const MenuContextKey: InjectionKey<Record<string, any> | null> = Symbol('MenuContext')
export const MenuStateContextKey: InjectionKey<any | null> = Symbol('MenuStateContext')
export const RootMenuTriggerStateContextKey: InjectionKey<RootMenuTriggerState | null> = Symbol('RootMenuTriggerStateContext')
export const SeparatorContextKey: InjectionKey<{elementType?: string} | undefined> = Symbol('SeparatorContext')
export const KeyboardContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('KeyboardContext')
export const MenuItemContextKey: InjectionKey<Record<string, any> | null> = Symbol('MenuItemContext')
export const SubmenuTriggerContextKey: InjectionKey<Record<string, any> | null> = Symbol('SubmenuTriggerContext')


// Symbol.for so root / TagGroup / Label entry bundles share one identity.
export const LabelContextKey: InjectionKey<Record<string, any> | undefined> = Symbol.for(
  'vue-aria-components.LabelContext',
)

export const SelectContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('SelectContext')
export const SelectStateContextKey: InjectionKey<any | null> = Symbol('SelectStateContext')
export const SelectValueContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('SelectValueContext')
export const ComboBoxContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('ComboBoxContext')
export const ComboBoxStateContextKey: InjectionKey<any | null> = Symbol('ComboBoxStateContext')
export const ComboBoxValueContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('ComboBoxValueContext')
// Symbol.for so root / ColorField / Input entry bundles share one identity
// (plain Symbol() is inlined per entry when tsup does not split shared chunks).
export const InputContextKey: InjectionKey<Record<string, any> | undefined> = Symbol.for(
  'vue-aria-components.InputContext',
)
export const TextAreaContextKey: InjectionKey<Record<string, any> | undefined> = Symbol('TextAreaContext')

// Symbol.for so root / TagGroup / Button entry bundles share one identity.
export const ButtonContextKey: InjectionKey<Record<string, any> | null | undefined> = Symbol.for(
  'vue-aria-components.ButtonContext',
)
export const HeadingContextKey: InjectionKey<Record<string, any> | null | undefined> = Symbol('HeadingContext')
