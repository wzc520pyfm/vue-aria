/*
 * Port of `packages/react-aria/src/tag/useTag.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1), adapted for Vue live getters.
 */

import {computed, toValue, type Ref} from 'vue'
import type {CollectionNode, Key, ListState} from 'vue-stately/useListState'
import {useGridListItem} from '../gridlist/useGridListItem'
import {useKeyboard} from '../interactions/useKeyboard'
import {useFocusable} from '../interactions/useFocusable'
import {useId} from '../utils/useId'
import {useDescription} from '../utils/useDescription'
import {getInteractionModality} from '../interactions/focusVisible'
import {useLocalizedStringFormatter} from '../i18n/useLocalizedStringFormatter'
import {filterDOMProps} from '../utils/filterDOMProps'
import {mergeProps} from '../utils/mergeProps'
import {hookData} from './useTagGroup'
import tagStrings from '../i18n/tagStrings'

export interface TagAria {
  /** Props for the tag row element. */
  rowProps: Record<string, any>
  /** Props for the tag cell element. */
  gridCellProps: Record<string, any>
  /** Props for the tag remove button. */
  removeButtonProps: Record<string, any>
  /** Whether the tag can be removed. */
  allowsRemoving: boolean
  isPressed: import('vue').Ref<boolean>
  isSelected: import('vue').ComputedRef<boolean>
  isFocused: import('vue').ComputedRef<boolean>
  isDisabled: import('vue').ComputedRef<boolean>
  isHovered: import('vue').Ref<boolean>
  allowsSelection: import('vue').ComputedRef<boolean>
  hasAction: import('vue').ComputedRef<boolean>
  isFocusVisible: import('vue').ComputedRef<boolean>
}

export interface AriaTagProps<T> {
  /** An object representing the tag. Contains all the relevant information that makes up the tag. */
  item: CollectionNode<T> | (() => CollectionNode<T>)
  'aria-label'?: string
  'aria-errormessage'?: string
}

/**
 * Provides the behavior and accessibility implementation for a tag component.
 */
export function useTag<T>(
  props: AriaTagProps<T>,
  state: ListState<T>,
  ref: Ref<HTMLElement | null>,
): TagAria {
  const stringFormatter = useLocalizedStringFormatter(tagStrings, '@react-aria/tag')
  const buttonId = useId()

  const item = computed(() => toValue(props.item as any) as CollectionNode<T>)

  const {
    rowProps: gridRowProps,
    gridCellProps: baseGridCellProps,
    descriptionProps: _descriptionProps,
    isFocused,
    isFocusVisible,
    isSelected,
    isDisabled,
    isPressed,
    isHovered,
    allowsSelection,
    hasAction,
  } = useGridListItem(
    {
      node: () => item.value as any,
      'aria-label': () =>
        (toValue(props['aria-label'] as any) as string | undefined) ||
        item.value['aria-label'] ||
        item.value.textValue,
    },
    state,
    ref,
  )
  void _descriptionProps

  const isItemDisabled = computed(
    () =>
      state.selectionManager.disabledKeys.has(item.value.key) ||
      !!item.value.props?.isDisabled ||
      isDisabled.value,
  )

  const doRemove = () => {
    const {onRemove} = hookData.get(state as any) || {}
    if (!onRemove || isItemDisabled.value) return
    if (state.selectionManager.isSelected(item.value.key)) {
      onRemove(new Set(state.selectionManager.selectedKeys))
    } else {
      onRemove(new Set([item.value.key]))
    }
  }

  const {keyboardProps} = useKeyboard({
    isDisabled: () => isItemDisabled.value || !hookData.get(state as any)?.onRemove,
    shortcuts: {
      Delete: doRemove,
      Backspace: doRemove,
    },
    allowRepeats: true,
  })

  const modality = () => {
    let m = getInteractionModality()
    if (m === 'virtual' && typeof window !== 'undefined' && 'ontouchstart' in window) {
      m = 'pointer'
    }
    return m
  }

  const description = () => {
    // SSR / non-DOM: skip description node creation (useDescription needs document).
    if (typeof document === 'undefined') return ''
    const data = hookData.get(state as any)
    const removable = !!data?.onRemove
    const m = modality()
    return removable && (m === 'keyboard' || m === 'virtual')
      ? stringFormatter.format('removeDescription')
      : ''
  }
  const descProps = useDescription(description)

  const isItemFocused = computed(() => item.value.key === state.selectionManager.focusedKey)
  const isCollectionFocused = computed(() => state.selectionManager.focusedKey != null)

  const {focusableProps} = useFocusable(
    {
      isDisabled: () => isItemDisabled.value,
    },
    ref,
  )

  const rowProps: Record<string, any> = mergeProps(
    focusableProps,
    gridRowProps,
    keyboardProps,
    {
      get tabIndex() {
        if (isItemDisabled.value) return undefined
        if (isItemFocused.value || !isCollectionFocused.value) return 0
        return -1
      },
      get 'aria-describedby'() {
        return descProps['aria-describedby']
      },
      get 'data-href'() {
        return item.value.props?.href || undefined
      },
      get 'data-target'() {
        return item.value.props?.target
      },
      get 'data-rel'() {
        return item.value.props?.rel
      },
      get 'data-download'() {
        const d = item.value.props?.download
        if (d == null || d === false) return undefined
        return typeof d === 'boolean' ? '' : String(d)
      },
    },
  )
  // Prefer data-href over a real href (Tag stays a non-anchor element).
  delete rowProps.href
  void filterDOMProps

  const gridCellProps = mergeProps(baseGridCellProps, {
    'aria-errormessage': props['aria-errormessage'],
    'aria-label': props['aria-label'],
  })

  const removeButtonProps: Record<string, any> = {
    get 'aria-label'() {
      return stringFormatter.format('removeButtonLabel')
    },
    get 'aria-labelledby'() {
      return `${buttonId.value} ${gridRowProps.id}`
    },
    get isDisabled() {
      return isItemDisabled.value
    },
    get id() {
      return buttonId.value
    },
    onPress: () => {
      const data = hookData.get(state as any)
      if (data?.onRemove && !isItemDisabled.value) {
        data.onRemove(new Set([item.value.key]))
      }
    },
  }

  return {
    removeButtonProps,
    rowProps,
    gridCellProps,
    isPressed,
    isSelected,
    isFocused,
    isDisabled,
    isHovered,
    allowsSelection,
    hasAction,
    isFocusVisible,
    get allowsRemoving() {
      return !!hookData.get(state as any)?.onRemove
    },
  }
}
