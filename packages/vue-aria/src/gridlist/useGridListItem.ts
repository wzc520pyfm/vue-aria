/*
 * Port of `packages/react-aria/src/gridlist/useGridListItem.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1), adapted for Vue. Tree expansion paths are included
 * for structural parity but GridList itself does not use TreeState.
 */

import {computed, ref as vueRef, toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import type {CollectionNode, Key, ListState} from 'vue-stately/useListState'
import {usePress} from '../interactions/press'
import {useHover} from '../interactions/hover'
import {useFocusVisible, getInteractionModality} from '../interactions/focusVisible'
import {getFocusableTreeWalker} from '../focus/useFocusScope'
import {focusSafely} from '../utils/focusSafely'
import {useId, useSlotId} from '../utils/useId'
import {useLocale} from '../i18n/I18nProvider'
import {getRowId, listMap} from './utils'
import {openSyntheticLink} from '../utils/openSyntheticLink'

export interface AriaGridListItemOptions {
  /** An object representing the list item. May be a live getter. */
  node: MaybeRefOrGetter<CollectionNode<unknown>>
  /** Whether the list row is contained in a virtual scroller. */
  isVirtualized?: boolean
  /** Whether selection should occur on press up instead of press down. */
  shouldSelectOnPressUp?: boolean
  /** Whether this item has children, even if not loaded yet. */
  hasChildItems?: boolean
  /**
   * Whether the row or its first focusable child element should be focused when the row is focused.
   * @default 'row'
   */
  focusMode?: 'child' | 'row'
  /**
   * Whether the row should support arrow key navigation even when the containing collection uses
   * tab keyboard navigation.
   */
  allowsArrowNavigation?: boolean
  isDisabled?: MaybeRefOrGetter<boolean | undefined>
  'aria-label'?: MaybeRefOrGetter<string | undefined>
  onAction?: () => void
}

export interface GridListItemAria {
  rowProps: Record<string, any>
  gridCellProps: Record<string, any>
  descriptionProps: Record<string, any>
  isFocused: import('vue').ComputedRef<boolean>
  isFocusVisible: import('vue').ComputedRef<boolean>
  isSelected: import('vue').ComputedRef<boolean>
  isDisabled: import('vue').ComputedRef<boolean>
  isPressed: import('vue').ComputedRef<boolean>
  isHovered: import('vue').Ref<boolean>
  allowsSelection: import('vue').ComputedRef<boolean>
  hasAction: import('vue').ComputedRef<boolean>
}

function lastFocusable(walker: ReturnType<typeof getFocusableTreeWalker>) {
  let next: HTMLElement | null = null
  let last: HTMLElement | null = null
  do {
    last = walker.lastChild() as HTMLElement | null
    if (last) next = last
  } while (last)
  return next
}

/**
 * Provides the behavior and accessibility implementation for a row in a grid list.
 */
export function useGridListItem<T>(
  props: AriaGridListItemOptions,
  state: ListState<T>,
  ref: Ref<HTMLElement | null>,
): GridListItemAria {
  const focusMode = props.focusMode ?? 'row'
  const allowsArrowNavigation = props.allowsArrowNavigation
  const locale = useLocale()
  const data = () => listMap.get(state as any)!
  const descriptionId = useId('vue-aria-gridlist-desc')
  const resolvedDescriptionId = useSlotId(descriptionId)
  const node = computed(() => toValue(props.node))

  const key = computed(() => node.value.key)
  const manager = state.selectionManager

  const isDisabled = computed(
    () => !!toValue(props.isDisabled) || manager.isDisabled(key.value),
  )
  const isSelected = computed(() => manager.isSelected(key.value))
  const hasLink = computed(() => manager.isLink(key.value))
  const linkBehavior = computed(() => (data()?.linkBehavior ?? 'action') as string)
  const hasLinkAction = computed(
    () => hasLink.value && linkBehavior.value !== 'selection',
  )
  const allowsActions = computed(() => {
    const listData = data()
    return (
      !isDisabled.value &&
      !!(listData?.onAction || props.onAction || node.value.props?.onAction || hasLinkAction.value)
    )
  })
  // linkBehavior override: links are not selectable (official useSelectableItem).
  const allowsSelection = computed(() => {
    if (isDisabled.value) return false
    if (hasLink.value && linkBehavior.value === 'override') return false
    return manager.selectionMode !== 'none' && manager.canSelectItem(key.value)
  })
  // Primary vs secondary action (official useSelectableItem).
  // When selectionBehavior is 'toggle', single-press may both select and act
  // (Vue GridList/TagGroup always wire a list-level onAction wrapper; matching
  // the prior dual-path keeps selection working when the collection is empty).
  const hasPrimaryAction = computed(() => {
    if (!allowsActions.value) return false
    if (manager.selectionBehavior === 'replace') return !allowsSelection.value
    return !allowsSelection.value
  })
  const hasSecondaryAction = computed(
    () =>
      allowsActions.value &&
      allowsSelection.value &&
      manager.selectionBehavior === 'replace',
  )
  const hasAction = computed(() => hasPrimaryAction.value || hasSecondaryAction.value || allowsActions.value)
  const hadPrimaryActionOnPressStart = vueRef(false)

  const focusVisibleState = useFocusVisible()
  const isFocused = computed(() => manager.isFocused && manager.focusedKey === key.value)
  const isKeyboardFocusVisible = computed(
    () => isFocused.value && focusVisibleState.isFocusVisible.value,
  )

  const keyWhenFocused = vueRef<Key | null>(null)

  const focus = () => {
    const el = ref.value
    if (!el) return

    if (focusMode === 'child') {
      if (el.contains(document.activeElement) && el !== document.activeElement) {
        return
      }
      const treeWalker = getFocusableTreeWalker(el, {tabbable: true})
      const focusable = treeWalker.nextNode() as HTMLElement | null
      if (focusable) {
        focusSafely(focusable)
        return
      }
    }

    // Don't shift focus to the row if a child already has focus, unless the
    // DOM node was reused for a different collection key (virtualizer).
    if (
      (keyWhenFocused.value != null && node.value.key !== keyWhenFocused.value) ||
      !el.contains(document.activeElement)
    ) {
      focusSafely(el)
    }
  }

  const shouldSelectOnPressUp = computed(() => {
    const listData = data()
    return !!(toValue(props.shouldSelectOnPressUp) || listData?.shouldSelectOnPressUp)
  })

  const triggerAction = () => {
    const listData = data()
    props.onAction?.()
    node.value.props?.onAction?.()
    listData?.onAction?.(key.value)
    // Official useSelectableItem.performAction also opens links. Tag uses
    // data-href (non-anchor); open synthetically. Native <a> (GridList) is left
    // to the browser.
    const linkBehavior = listData?.linkBehavior ?? 'action'
    if (hasLink.value && linkBehavior !== 'selection' && ref.value?.hasAttribute('data-href')) {
      openSyntheticLink(ref.value, {})
    }
  }

  const onSelect = (e?: any) => {
    if (!allowsSelection.value || isDisabled.value) return
    manager.select(key.value, e)
  }

  const isFromSelectionCheckbox = (e: {target?: EventTarget | null; currentTarget?: EventTarget | null}) => {
    const target = e.target as Element | null
    if (!target || typeof (target as any).closest !== 'function') return false
    // Pointer events on the row's selection checkbox should not also toggle via row press.
    return !!(
      target.closest('input[type="checkbox"]') ||
      target.closest('[role="checkbox"]') ||
      target.closest('label')
    )
  }

  const isActionKey = (key?: string) => key === 'Enter'
  const isSelectionKey = (key?: string) => key === ' '

  const {pressProps, isPressed} = usePress({
    isDisabled,
    onPressStart: (e) => {
      if (isFromSelectionCheckbox(e as any)) return
      hadPrimaryActionOnPressStart.value = hasPrimaryAction.value
      if (e.pointerType === 'keyboard') {
        // Space selects; Enter performs action on key up (onPress).
        if (allowsSelection.value && (!allowsActions.value || isSelectionKey((e as any).key))) {
          onSelect(e)
        }
      } else if (e.pointerType === 'mouse' && !shouldSelectOnPressUp.value) {
        if (manager.selectionBehavior === 'replace') {
          // Replace: select on mouse down unless a primary action will occur on mouse up.
          if (allowsSelection.value && !hasPrimaryAction.value) onSelect(e)
        } else {
          // Toggle: select on mouse down (action fires on press if present).
          if (allowsSelection.value) onSelect(e)
        }
        manager.setFocusedKey(key.value)
      } else if (e.pointerType !== 'virtual') {
        manager.setFocusedKey(key.value)
      }
    },
    onPress: (e) => {
      if (isFromSelectionCheckbox(e as any)) return
      if (e.pointerType === 'touch' || e.pointerType === 'pen' || e.pointerType === 'virtual') {
        if (allowsSelection.value) onSelect(e)
        if (allowsActions.value) triggerAction()
        return
      }
      if (e.pointerType === 'keyboard') {
        if (allowsActions.value && isActionKey((e as any).key)) triggerAction()
        return
      }
      if (e.pointerType === 'mouse' && !shouldSelectOnPressUp.value) {
        if (manager.selectionBehavior === 'replace') {
          if (hadPrimaryActionOnPressStart.value) triggerAction()
        } else if (allowsActions.value) {
          triggerAction()
        }
      }
    },
    onPressUp: (e) => {
      if (isFromSelectionCheckbox(e as any)) return
      if (e.pointerType === 'mouse' && shouldSelectOnPressUp.value) {
        if (manager.selectionBehavior === 'replace' && hasPrimaryAction.value) {
          triggerAction()
        } else {
          if (allowsSelection.value) onSelect(e)
          if (manager.selectionBehavior !== 'replace' && allowsActions.value) triggerAction()
        }
      }
    },
  })

  // Double click with selectionBehavior = 'replace' performs the secondary action.
  const onDoubleClick = (e: MouseEvent) => {
    if (hasSecondaryAction.value) {
      e.stopPropagation()
      e.preventDefault()
      triggerAction()
    }
  }

  const {hoverProps, isHovered} = useHover({
    isDisabled: () => isDisabled.value || (!allowsSelection.value && !hasAction.value),
  })

  const onKeyDownCapture = (e: KeyboardEvent) => {
    const listData = data()
    const keyboardNavigationBehavior = listData?.keyboardNavigationBehavior ?? 'arrow'
    const activeElement = document.activeElement
    const row = ref.value
    if (!row || !activeElement || !row.contains(e.target as Node)) return

    const walker = getFocusableTreeWalker(row)
    walker.currentNode = activeElement as HTMLElement

    if (keyboardNavigationBehavior !== 'arrow' && !allowsArrowNavigation) return

    const direction = locale.direction

    switch (e.key) {
      case 'ArrowLeft': {
        if (keyboardNavigationBehavior === 'arrow' || allowsArrowNavigation) {
          const focusable =
            direction === 'rtl'
              ? (walker.nextNode() as HTMLElement | null)
              : (walker.previousNode() as HTMLElement | null)
          if (focusable) {
            e.preventDefault()
            e.stopPropagation()
            focusSafely(focusable)
          } else {
            e.preventDefault()
            e.stopPropagation()
            if (direction === 'rtl') {
              focusSafely(row)
            } else {
              walker.currentNode = row
              const lastElement = lastFocusable(walker)
              if (lastElement) focusSafely(lastElement)
            }
          }
        }
        break
      }
      case 'ArrowRight': {
        if (keyboardNavigationBehavior === 'arrow' || allowsArrowNavigation) {
          const focusable =
            direction === 'rtl'
              ? (walker.previousNode() as HTMLElement | null)
              : (walker.nextNode() as HTMLElement | null)
          if (focusable) {
            e.preventDefault()
            e.stopPropagation()
            focusSafely(focusable)
          } else {
            e.preventDefault()
            e.stopPropagation()
            if (direction === 'ltr') {
              focusSafely(row)
            } else {
              walker.currentNode = row
              const lastElement = lastFocusable(walker)
              if (lastElement) focusSafely(lastElement)
            }
          }
        }
        break
      }
      case 'ArrowUp':
      case 'ArrowDown': {
        if (!e.altKey && row.contains(e.target as Node)) {
          e.stopPropagation()
          e.preventDefault()
          row.parentElement?.dispatchEvent(
            new KeyboardEvent(e.type, {
              key: e.key,
              code: e.code,
              bubbles: true,
              cancelable: true,
              shiftKey: e.shiftKey,
              ctrlKey: e.ctrlKey,
              metaKey: e.metaKey,
              altKey: e.altKey,
            }),
          )
        }
        break
      }
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const listData = data()
    const keyboardNavigationBehavior = listData?.keyboardNavigationBehavior ?? 'arrow'
    const activeElement = document.activeElement
    const row = ref.value
    if (!row || !activeElement || !row.contains(e.target as Node)) return

    if (keyboardNavigationBehavior === 'tab') {
      if (e.target !== row && e.key !== 'Tab') {
        e.stopPropagation()
        return
      }
    }

    if (e.key === 'Tab' && keyboardNavigationBehavior === 'tab') {
      const walker = getFocusableTreeWalker(row, {tabbable: true})
      walker.currentNode = activeElement as HTMLElement
      const next = e.shiftKey ? walker.previousNode() : walker.nextNode()
      if (next) {
        e.stopPropagation()
      }
    }
  }

  const onFocus = (e: FocusEvent) => {
    keyWhenFocused.value = node.value.key
    if (e.target !== ref.value) {
      // Child focused: set focused key unless keyboard focus-visible (roving tab index).
      if (getInteractionModality() !== 'keyboard' && !focusVisibleState.isFocusVisible.value) {
        manager.setFocusedKey(node.value.key)
      }
      return
    }

    // Row itself focused — keep selection manager in sync (useSelectableItem parity).
    if (!manager.isFocused) manager.setFocused(true)
    manager.setFocusedKey(node.value.key)

    if (
      focusMode === 'child' &&
      e.relatedTarget &&
      ref.value?.contains(e.relatedTarget as Element)
    ) {
      return
    }

    requestAnimationFrame(() => {
      if (focusMode === 'child' && document.activeElement === ref.value) {
        focus()
      }
    })
  }

  const rowId = computed(() => getRowId(state, key.value))

  const rowProps: Record<string, any> = {}
  for (const src of [pressProps, hoverProps]) {
    for (const k of Object.keys(src)) rowProps[k] = (src as any)[k]
  }
  rowProps.onDblclick = onDoubleClick
  rowProps.onDblClick = onDoubleClick

  const baseOnKeyDown = rowProps.onKeyDown
  rowProps.onKeyDown = (e: KeyboardEvent) => {
    onKeyDown(e)
    if (!(e as any).cancelBubble && !e.defaultPrevented) {
      // Continue to press handlers unless stopped
    }
    if (!(e as any)._propagationStopped) {
      baseOnKeyDown?.(e)
    }
  }
  rowProps.onKeydown = rowProps.onKeyDown

  Object.defineProperties(rowProps, {
    role: {value: 'row', enumerable: true, configurable: true},
    id: {get: () => rowId.value, enumerable: true, configurable: true},
    tabIndex: {
      get: () => {
        const listData = data()
        if (
          focusMode === 'child' &&
          allowsArrowNavigation &&
          listData?.keyboardNavigationBehavior === 'tab'
        ) {
          return -1
        }
        return isFocused.value ? 0 : -1
      },
      enumerable: true,
      configurable: true,
    },
    'aria-label': {
      get: () =>
        (toValue(props['aria-label']) as string | undefined) ||
        node.value['aria-label'] ||
        node.value.textValue ||
        undefined,
      enumerable: true,
      configurable: true,
    },
    'aria-selected': {
      get: () =>
        manager.canSelectItem(key.value) ? manager.isSelected(key.value) : undefined,
      enumerable: true,
      configurable: true,
    },
    'aria-disabled': {
      get: () => (manager.isDisabled(key.value) ? true : undefined),
      enumerable: true,
      configurable: true,
    },
    'aria-labelledby': {
      get: () => {
        const label =
          (toValue(props['aria-label']) as string | undefined) ||
          node.value['aria-label'] ||
          node.value.textValue
        return resolvedDescriptionId.value && label
          ? `${rowId.value} ${resolvedDescriptionId.value}`
          : undefined
      },
      enumerable: true,
      configurable: true,
    },
    onKeyDownCapture: {
      get: () => {
        const listData = data()
        return listData?.keyboardNavigationBehavior === 'arrow' || allowsArrowNavigation
          ? onKeyDownCapture
          : undefined
      },
      enumerable: true,
      configurable: true,
    },
    onKeydownCapture: {
      get: () => rowProps.onKeyDownCapture,
      enumerable: true,
      configurable: true,
    },
    onFocus: {value: onFocus, enumerable: true, configurable: true},
  })

  if (props.isVirtualized) {
    Object.defineProperty(rowProps, 'aria-rowindex', {
      get: () => {
        const collection = state.collection.value
        let hasSection = false
        for (const k of collection.getKeys()) {
          if (collection.getItem(k)?.type === 'section') {
            hasSection = true
            break
          }
        }
        if (hasSection) {
          return (
            [...collection.getKeys()]
              .filter((k) => collection.getItem(k)?.type !== 'section')
              .findIndex((k) => k === node.value.key) + 1
          )
        }
        return (node.value.index ?? 0) + 1
      },
      enumerable: true,
      configurable: true,
    })
  }

  // Synthetic link attrs for href items that keep action/selection behavior
  Object.defineProperty(rowProps, 'href', {
    get: () => {
      const listData = data()
      const linkBehavior = listData?.linkBehavior ?? 'action'
      if (hasLink.value && hasAction.value && linkBehavior !== 'selection') {
        return node.value.props?.href
      }
      return undefined
    },
    enumerable: true,
    configurable: true,
  })

  const gridCellProps = {
    role: 'gridcell',
    'aria-colindex': 1,
  }

  return {
    rowProps,
    gridCellProps,
    descriptionProps: {
      get id() {
        return descriptionId.value
      },
    },
    isFocused,
    isFocusVisible: isKeyboardFocusVisible,
    isSelected,
    isDisabled,
    isPressed,
    isHovered,
    allowsSelection,
    hasAction,
  }
}
