/*
 * Port of `packages/react-aria/src/tag/useTagGroup.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1), adapted for Vue live getters.
 */

import {computed, ref as vueRef, toValue, watch, type Ref} from 'vue'
import type {Key, ListState} from 'vue-stately/useListState'
import {ListKeyboardDelegate} from '../listbox/useListKeyboardDelegate'
import {useField} from '../label/useField'
import {useFocusWithin} from '../interactions/useFocusWithin'
import {useLocale} from '../i18n/I18nProvider'
import {filterDOMProps} from '../utils/filterDOMProps'
import {mergeProps} from '../utils/mergeProps'
import {useGridList, type AriaGridListProps} from '../gridlist/useGridList'

export interface TagGroupAria {
  /** Props for the tag grouping element. */
  gridProps: Record<string, any>
  /** Props for the tag group's visible label (if any). */
  labelProps: Record<string, any>
  /** Props for the tag group description element, if any. */
  descriptionProps: Record<string, any>
  /** Props for the tag group error message element, if any. */
  errorMessageProps: Record<string, any>
}

export interface AriaTagGroupProps<T>
  extends
    Pick<AriaGridListProps<T>, 'escapeKeyBehavior' | 'onAction'>,
    Omit<AriaGridListProps<T>, 'keyboardNavigationBehavior' | 'escapeKeyBehavior' | 'onAction'> {
  /**
   * How multiple selection should behave in the collection.
   * @default 'toggle'
   */
  selectionBehavior?: 'toggle' | 'replace'
  /** Whether selection should occur on press up instead of press down. */
  shouldSelectOnPressUp?: boolean
  /** Handler that is called when a user deletes a tag. */
  onRemove?: (keys: Set<Key>) => void
  /** An error message for the field. */
  errorMessage?: unknown
  label?: unknown
  description?: unknown
  /**
   * Whether pressing the escape key should clear selection in the TagGroup or not.
   * @default 'clearSelection'
   */
  escapeKeyBehavior?: 'clearSelection' | 'none'
}

export interface AriaTagGroupOptions<T> extends Omit<AriaTagGroupProps<T>, 'children'> {
  /**
   * An optional keyboard delegate to handle arrow key navigation,
   * to override the default.
   */
  keyboardDelegate?: any
}

interface HookData {
  onRemove?: (keys: Set<Key>) => void
}

/** Private channel between useTagGroup and useTag for onRemove. Not public. */
export const hookData: WeakMap<ListState<any>, HookData> = new WeakMap()

/**
 * Provides the behavior and accessibility implementation for a tag group component.
 */
export function useTagGroup<T>(
  props: AriaTagGroupOptions<T>,
  state: ListState<T>,
  ref: Ref<HTMLElement | null>,
): TagGroupAria {
  const locale = useLocale()
  const collator = new Intl.Collator(undefined, {usage: 'search', sensitivity: 'base'})

  const keyboardDelegate = computed(() => {
    const provided = toValue(props.keyboardDelegate as any)
    if (provided) return provided
    const base = new ListKeyboardDelegate({
      collection: () => state.collection.value as any,
      ref,
      collator,
      orientation: 'horizontal',
      direction: locale.direction,
      disabledKeys: () => state.selectionManager.disabledKeys,
      disabledBehavior: () => state.selectionManager.disabledBehavior as any,
    })
    // useGridList's horizontal ArrowLeft/Right path does not apply shouldFocusWrap;
    // wrap in the delegate so TagGroup matches the official pin.
    return {
      getKeyBelow: (key: Key) => base.getKeyBelow(key) ?? base.getFirstKey(),
      getKeyAbove: (key: Key) => base.getKeyAbove(key) ?? base.getLastKey(),
      getFirstKey: () => base.getFirstKey(),
      getLastKey: () => base.getLastKey(),
      getKeyForSearch: (search: string, fromKey?: Key) =>
        base.getKeyForSearch(search, fromKey),
      getNextKey: (key: Key) => base.getKeyBelow(key) ?? base.getFirstKey(),
      getPreviousKey: (key: Key) => base.getKeyAbove(key) ?? base.getLastKey(),
      getKeyPageBelow: (key: Key) => base.getKeyPageBelow(key),
      getKeyPageAbove: (key: Key) => base.getKeyPageAbove(key),
    }
  })

  const {labelProps, fieldProps, descriptionProps, errorMessageProps} = useField({
    id: () => toValue(props.id as any),
    label: () => toValue(props.label as any),
    'aria-label': () => toValue(props['aria-label'] as any),
    'aria-labelledby': () => toValue(props['aria-labelledby'] as any),
    'aria-describedby': () => toValue(props['aria-describedby'] as any),
    description: () => toValue(props.description as any),
    errorMessage: () => toValue(props.errorMessage as any),
    labelElementType: 'span',
  })

  const {gridProps: baseGridProps} = useGridList(
    {
      id: () => toValue(props.id as any),
      autoFocus: () => toValue(props.autoFocus as any),
      onAction: props.onAction,
      disabledBehavior: () => toValue(props.disabledBehavior as any),
      shouldSelectOnPressUp: () => !!toValue(props.shouldSelectOnPressUp as any),
      selectionMode: () => toValue(props.selectionMode as any),
      selectionBehavior: () => toValue(props.selectionBehavior as any) ?? 'toggle',
      disabledKeys: () => toValue(props.disabledKeys as any),
      selectedKeys: () => toValue(props.selectedKeys as any),
      defaultSelectedKeys: () => toValue(props.defaultSelectedKeys as any),
      disallowEmptySelection: () => !!toValue(props.disallowEmptySelection as any),
      escapeKeyBehavior: () =>
        (toValue(props.escapeKeyBehavior as any) as any) ?? 'clearSelection',
      // Internal to useGridList — not a public AriaTagGroupProps field.
      orientation: 'horizontal',
      keyboardDelegate: () => keyboardDelegate.value,
      shouldFocusWrap: true,
      linkBehavior: 'override',
      keyboardNavigationBehavior: 'tab',
      'aria-label': () =>
        toValue(props['aria-label'] as any) ?? fieldProps['aria-label'],
      'aria-labelledby': () =>
        toValue(props['aria-labelledby'] as any) ?? fieldProps['aria-labelledby'],
      'aria-describedby': () => fieldProps['aria-describedby'],
      'aria-details': () => toValue(props['aria-details'] as any),
    } as any,
    state,
    ref,
  )

  const isFocusWithin = vueRef(false)
  const {focusWithinProps} = useFocusWithin({
    onFocusWithinChange: (v) => {
      isFocusWithin.value = v
    },
  })

  // If the last tag is removed while focus is still inside the group, focus the container.
  const prevCount = vueRef(state.collection.value.size)
  watch(
    () => state.collection.value.size,
    (size) => {
      if (ref.value && prevCount.value > 0 && size === 0 && isFocusWithin.value) {
        try {
          ref.value.focus()
        } catch {
          // jsdom / environments without focus support
        }
      }
      prevCount.value = size
    },
  )

  // Keep hookData live so useTag can read onRemove via the same ListState identity
  // that useGridList stores in listMap.
  const syncHookData = () => {
    hookData.set(state as any, {onRemove: props.onRemove})
  }
  syncHookData()

  const gridProps: Record<string, any> = mergeProps(baseGridProps, filterDOMProps(props as any), focusWithinProps, {
    get role() {
      syncHookData()
      return state.collection.value.size ? 'grid' : 'group'
    },
    'aria-atomic': false,
    'aria-relevant': 'additions',
    get 'aria-live'() {
      return isFocusWithin.value ? 'polite' : 'off'
    },
    get 'aria-label'() {
      return fieldProps['aria-label'] ?? toValue(props['aria-label'] as any)
    },
    get 'aria-labelledby'() {
      return fieldProps['aria-labelledby'] ?? toValue(props['aria-labelledby'] as any)
    },
    get 'aria-describedby'() {
      return fieldProps['aria-describedby']
    },
  })

  return {
    gridProps,
    labelProps,
    descriptionProps,
    errorMessageProps,
  }
}
