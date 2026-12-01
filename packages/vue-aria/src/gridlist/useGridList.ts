/*
 * Port of `packages/react-aria/src/gridlist/useGridList.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc
 * (react-aria@3.53.1), adapted for Vue live getters.
 */

import {computed, onMounted, ref as vueRef, toValue, type MaybeRefOrGetter, type Ref} from 'vue'
import type {Key, ListState} from 'vue-stately/useListState'
import {ListKeyboardDelegate} from '../listbox/useListKeyboardDelegate'
import {useTypeSelect} from '../listbox/useTypeSelect'
import {useId} from '../utils/useId'
import {useFocusVisible} from '../interactions/focusVisible'
import {useLocale} from '../i18n/I18nProvider'
import {useHasTabbableChild} from '../tabs/useHasTabbableChild'
import {useHighlightSelectionDescription} from '../grid/useHighlightSelectionDescription'
import {useGridSelectionAnnouncement} from '../grid/useGridSelectionAnnouncement'
import {listMap} from './utils'

export interface GridListProps<T> {
  autoFocus?: boolean | 'first' | 'last'
  onAction?: (key: Key) => void
  /** @default 'all' */
  disabledBehavior?: 'all' | 'selection'
  shouldSelectOnPressUp?: boolean
  selectionMode?: 'none' | 'single' | 'multiple'
  selectionBehavior?: 'toggle' | 'replace'
  disabledKeys?: Iterable<Key>
  selectedKeys?: 'all' | Iterable<Key>
  defaultSelectedKeys?: 'all' | Iterable<Key>
  disallowEmptySelection?: boolean
}

export interface AriaGridListProps<T> extends GridListProps<T> {
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-details'?: string
  /**
   * Whether keyboard navigation to focusable elements within grid list items is
   * via the left/right arrow keys or the tab key.
   * @default 'arrow'
   */
  keyboardNavigationBehavior?: 'arrow' | 'tab'
  /**
   * Whether pressing the escape key should clear selection in the grid list or not.
   * @default 'clearSelection'
   */
  escapeKeyBehavior?: 'clearSelection' | 'none'
}

export interface AriaGridListOptions<T> extends Omit<AriaGridListProps<T>, 'children'> {
  isVirtualized?: boolean
  /** @default false */
  disallowTypeAhead?: boolean
  keyboardDelegate?: any
  layoutDelegate?: unknown
  /** @default false */
  shouldFocusWrap?: boolean
  /**
   * The behavior of links in the collection.
   * @default 'action'
   */
  linkBehavior?: 'action' | 'selection' | 'override'
  UNSTABLE_focusOnEntry?: 'first' | 'last'
  layout?: 'stack' | 'grid'
  orientation?: 'vertical' | 'horizontal'
  disallowSelectAll?: boolean
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onFocusChange?: (isFocused: boolean) => void
}

export interface GridListAria {
  /** Props for the grid element. */
  gridProps: Record<string, any>
}

function isCtrlKeyPressed(e: KeyboardEvent) {
  if (typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform)) return e.metaKey
  return e.ctrlKey
}

/**
 * Provides the behavior and accessibility implementation for a list component with interactive
 * children. A grid list displays data in a single column and enables a user to navigate its
 * contents via directional navigation keys.
 */
export function useGridList<T>(
  props: AriaGridListOptions<T>,
  state: ListState<T>,
  ref: Ref<HTMLElement | null>,
): GridListAria {
  const linkBehavior = computed(
    () => (toValue(props.linkBehavior as any) ?? 'action') as 'action' | 'selection' | 'override',
  )
  const keyboardNavigationBehavior = computed(
    () => (toValue(props.keyboardNavigationBehavior as any) ?? 'arrow') as 'arrow' | 'tab',
  )
  const escapeKeyBehavior = computed(
    () => (toValue(props.escapeKeyBehavior as any) ?? 'clearSelection') as 'clearSelection' | 'none',
  )
  const shouldFocusWrap = computed(() => !!toValue(props.shouldFocusWrap as any))
  const disallowTypeAhead = computed(() => !!toValue(props.disallowTypeAhead as any))
  const disallowSelectAll = computed(() => !!toValue(props.disallowSelectAll as any))
  const disallowEmptySelection = computed(() => !!toValue(props.disallowEmptySelection as any))
  const orientation = computed(
    () => (toValue(props.orientation as any) ?? 'vertical') as 'vertical' | 'horizontal',
  )
  const layout = computed(() => (toValue(props.layout as any) ?? 'stack') as 'stack' | 'grid')
  const isVirtualized = computed(() => !!toValue(props.isVirtualized as any))
  const selectionBehavior = computed(
    () => state.selectionManager.selectionBehavior as 'toggle' | 'replace',
  )

  if (!toValue(props['aria-label'] as any) && !toValue(props['aria-labelledby'] as any)) {
    console.warn('An aria-label or aria-labelledby prop is required for accessibility.')
  }

  const generatedId = useId('vue-aria-gridlist')
  const id = computed(() => (toValue(props.id as any) as string | undefined) ?? generatedId.value)

  listMap.set(state as any, {
    id: id.value,
    onAction: props.onAction,
    linkBehavior: linkBehavior.value,
    keyboardNavigationBehavior: keyboardNavigationBehavior.value,
    shouldSelectOnPressUp: !!toValue(props.shouldSelectOnPressUp as any),
  })

  // Keep listMap entries live as options change.
  const syncListMap = () => {
    listMap.set(state as any, {
      id: id.value,
      onAction: props.onAction,
      linkBehavior: linkBehavior.value,
      keyboardNavigationBehavior: keyboardNavigationBehavior.value,
      shouldSelectOnPressUp: !!toValue(props.shouldSelectOnPressUp as any),
    })
  }

  const locale = useLocale()
  const collator = new Intl.Collator(undefined, {usage: 'search', sensitivity: 'base'})
  const delegate = computed(() => {
    const provided = toValue(props.keyboardDelegate as any)
    if (provided) return provided
    return new ListKeyboardDelegate({
      collection: () => state.collection.value as any,
      ref,
      collator,
      disabledKeys: () => state.selectionManager.disabledKeys,
      disabledBehavior: () => state.selectionManager.disabledBehavior as any,
      layout: layout.value,
      orientation: orientation.value,
      direction: locale.direction,
    })
  })

  const typeSelect = disallowTypeAhead.value
    ? {typeSelectProps: {}}
    : useTypeSelect({
        keyboardDelegate: delegate.value as any,
        selectionManager: state.selectionManager as any,
      })

  // Re-bind typeahead when disallow flag flips — use a live getter wrapper.
  const typeSelectProps = {
    onKeyDownCapture: (e: KeyboardEvent) => {
      if (disallowTypeAhead.value) return
      typeSelect.typeSelectProps.onKeyDownCapture?.(e)
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (disallowTypeAhead.value) return
      typeSelect.typeSelectProps.onKeyDown?.(e)
    },
  }

  const focusVisible = useFocusVisible()
  const focusPropsOnFocus = focusVisible.focusProps.onFocus
  const focusPropsOnBlur = focusVisible.focusProps.onBlur

  const onFocus = (e: FocusEvent) => {
    syncListMap()
    if (!state.selectionManager.isFocused) {
      state.selectionManager.setFocused(true)
      props.onFocusChange?.(true)
    }
    focusPropsOnFocus(e)
    const autoFocus = toValue(props.autoFocus as any)
    if (state.selectionManager.focusedKey == null && autoFocus) {
      let key: Key | null = null
      if (autoFocus === 'last') key = delegate.value.getLastKey?.() ?? null
      else key = state.selectionManager.firstSelectedKey ?? delegate.value.getFirstKey?.() ?? null
      if (key != null) state.selectionManager.setFocusedKey(key)
    }
    props.onFocus?.(e)
  }

  const onBlur = (e: FocusEvent) => {
    focusPropsOnBlur(e)
    if (ref.value && !(e.relatedTarget instanceof Node && ref.value.contains(e.relatedTarget))) {
      state.selectionManager.setFocused(false)
      props.onFocusChange?.(false)
    }
    props.onBlur?.(e)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    syncListMap()
    typeSelectProps.onKeyDownCapture?.(e)
    if (e.defaultPrevented) return
    typeSelectProps.onKeyDown?.(e)
    if (e.defaultPrevented) return

    const manager = state.selectionManager
    const d = delegate.value
    const focusedKey = manager.focusedKey
    const isFocusOnContainer = ref.value != null && document.activeElement === ref.value
    const selectOnFocus = selectionBehavior.value === 'replace'

    switch (e.key) {
      case 'ArrowDown': {
        if (orientation.value === 'horizontal' && layout.value !== 'grid') break
        e.preventDefault()
        const next =
          focusedKey == null || isFocusOnContainer
            ? (focusedKey ?? d.getFirstKey?.() ?? null)
            : d.getKeyBelow?.(focusedKey)
        const key =
          focusedKey == null || isFocusOnContainer
            ? (next ?? d.getFirstKey?.() ?? null)
            : (next ?? (shouldFocusWrap.value ? d.getFirstKey?.() : null))
        if (key != null) {
          manager.setFocusedKey(key)
          if (selectOnFocus && !e.shiftKey && !isCtrlKeyPressed(e)) manager.replaceSelection(key)
          else if (e.shiftKey && manager.selectionMode === 'multiple') manager.extendSelection(key)
        }
        break
      }
      case 'ArrowUp': {
        if (orientation.value === 'horizontal' && layout.value !== 'grid') break
        e.preventDefault()
        const prev =
          focusedKey == null || isFocusOnContainer
            ? (focusedKey ?? d.getLastKey?.() ?? null)
            : d.getKeyAbove?.(focusedKey)
        const key =
          focusedKey == null || isFocusOnContainer
            ? (prev ?? d.getLastKey?.() ?? null)
            : (prev ?? (shouldFocusWrap.value ? d.getLastKey?.() : null))
        if (key != null) {
          manager.setFocusedKey(key)
          if (selectOnFocus && !e.shiftKey && !isCtrlKeyPressed(e)) manager.replaceSelection(key)
          else if (e.shiftKey && manager.selectionMode === 'multiple') manager.extendSelection(key)
        }
        break
      }
      case 'ArrowLeft':
      case 'ArrowRight': {
        // Collection-level left/right only move between rows when horizontal.
        // When keyboardNavigationBehavior is 'arrow', row-level capture handles
        // focusable children; when orientation is horizontal, move between items.
        if (orientation.value === 'horizontal' || layout.value === 'grid') {
          e.preventDefault()
          const goingNext =
            locale.direction === 'rtl' ? e.key === 'ArrowLeft' : e.key === 'ArrowRight'
          const next = goingNext
            ? focusedKey == null
              ? d.getFirstKey?.()
              : d.getKeyBelow?.(focusedKey)
            : focusedKey == null
              ? d.getLastKey?.()
              : d.getKeyAbove?.(focusedKey)
          if (next != null) {
            manager.setFocusedKey(next)
            if (selectOnFocus && !e.shiftKey && !isCtrlKeyPressed(e)) manager.replaceSelection(next)
            else if (e.shiftKey && manager.selectionMode === 'multiple') manager.extendSelection(next)
          }
        }
        break
      }
      case 'Home': {
        e.preventDefault()
        const key = d.getFirstKey?.()
        if (key != null) {
          manager.setFocusedKey(key)
          if (e.shiftKey && manager.selectionMode === 'multiple') manager.extendSelection(key)
          else if (selectOnFocus) manager.replaceSelection(key)
        }
        break
      }
      case 'End': {
        e.preventDefault()
        const key = d.getLastKey?.()
        if (key != null) {
          manager.setFocusedKey(key)
          if (e.shiftKey && manager.selectionMode === 'multiple') manager.extendSelection(key)
          else if (selectOnFocus) manager.replaceSelection(key)
        }
        break
      }
      case 'Escape': {
        if (
          escapeKeyBehavior.value === 'clearSelection' &&
          !disallowEmptySelection.value &&
          manager.selectedKeys.size > 0
        ) {
          e.preventDefault()
          e.stopPropagation()
          manager.clearSelection()
        }
        break
      }
      case 'a': {
        if (
          (e.ctrlKey || e.metaKey) &&
          manager.selectionMode === 'multiple' &&
          !disallowSelectAll.value
        ) {
          e.preventDefault()
          manager.selectAll()
        }
        break
      }
    }
  }

  const descriptionProps = useHighlightSelectionDescription({
    selectionManager: state.selectionManager,
    hasItemActions: !!props.onAction,
  })

  const hasTabbableChild = useHasTabbableChild(ref, {
    isDisabled: () => state.collection.value.size !== 0,
  })

  useGridSelectionAnnouncement({}, state)

  const autoFocusRef = vueRef(toValue(props.autoFocus as any))
  onMounted(() => {
    syncListMap()
    if (!autoFocusRef.value) return
    const autoFocus = toValue(props.autoFocus as any)
    let focusedKey: Key | null = null
    const entry = toValue(props.UNSTABLE_focusOnEntry as any)
    if (autoFocus === 'first' || entry === 'first') focusedKey = delegate.value.getFirstKey?.() ?? null
    else if (autoFocus === 'last' || entry === 'last') focusedKey = delegate.value.getLastKey?.() ?? null
    else if (autoFocus) focusedKey = delegate.value.getFirstKey?.() ?? null
    const selectedKeys = state.selectionManager.selectedKeys
    if (selectedKeys.size) {
      for (const key of selectedKeys) {
        if (state.selectionManager.canSelectItem(key)) {
          focusedKey = key
          break
        }
      }
    }
    state.selectionManager.setFocused(true)
    state.selectionManager.setFocusedKey(focusedKey)
    const selectOnFocus = selectionBehavior.value === 'replace'
    if (
      focusedKey != null &&
      selectOnFocus &&
      selectedKeys.size === 0 &&
      state.selectionManager.canSelectItem(focusedKey)
    ) {
      state.selectionManager.replaceSelection(focusedKey)
    }
    if (focusedKey == null && ref.value) {
      try {
        ref.value.focus?.()
      } catch {
        // jsdom / environments without focus support
      }
    }
    if (state.collection.value.size > 0) {
      autoFocusRef.value = false
    }
  })

  const gridProps: Record<string, any> = {}
  Object.defineProperties(gridProps, {
    role: {value: 'grid', enumerable: true},
    id: {
      get: () => {
        syncListMap()
        return id.value
      },
      enumerable: true,
    },
    'aria-label': {
      get: () => toValue(props['aria-label'] as any) as string | undefined,
      enumerable: true,
    },
    'aria-labelledby': {
      get: () => toValue(props['aria-labelledby'] as any) as string | undefined,
      enumerable: true,
    },
    'aria-describedby': {
      get: () =>
        [toValue(props['aria-describedby'] as any), descriptionProps['aria-describedby']]
          .filter(Boolean)
          .join(' ') || undefined,
      enumerable: true,
    },
    'aria-details': {
      get: () => toValue(props['aria-details'] as any) as string | undefined,
      enumerable: true,
    },
    'aria-multiselectable': {
      get: () => (state.selectionManager.selectionMode === 'multiple' ? 'true' : undefined),
      enumerable: true,
    },
    'aria-rowcount': {
      get: () => (isVirtualized.value ? state.collection.value.size : undefined),
      enumerable: true,
    },
    'aria-colcount': {
      get: () => (isVirtualized.value ? 1 : undefined),
      enumerable: true,
    },
    // Empty collection: remain tabbable unless a child is already tabbable.
    tabIndex: {
      get: () => {
        if (state.collection.value.size === 0) {
          return hasTabbableChild.value ? -1 : 0
        }
        return state.selectionManager.focusedKey == null ? 0 : -1
      },
      enumerable: true,
    },
    onKeyDown: {value: onKeyDown, enumerable: true},
    onKeydown: {value: onKeyDown, enumerable: true},
    onFocus: {value: onFocus, enumerable: true},
    onBlur: {value: onBlur, enumerable: true},
  })

  return {gridProps}
}
