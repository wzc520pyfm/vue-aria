import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {useGridList, useGridListItem, useGridListSection, useGridListSelectionCheckbox} from 'vue-aria/useGridList'
import {useListState} from 'vue-stately/useListState'
import {dispatchKey} from '../../../../../test/dom-events'

function mountInDoc(component: any) {
  return mount(component, {attachTo: document.body})
}

describe('useGridList', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('warns when aria-label and aria-labelledby are missing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => [
              {key: 'a', type: 'item', value: {key: 'a'}, index: 0, level: 0, hasChildNodes: false, parentKey: null, textValue: 'A'},
            ],
            selectionMode: () => 'none',
          } as any)
          const {gridProps} = useGridList({} as any, state as any, listRef)
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    expect(warn).toHaveBeenCalledWith(
      'An aria-label or aria-labelledby prop is required for accessibility.',
    )
  })

  it('exposes role=grid and aria-multiselectable for multiple selection', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => [
              {key: 'a', type: 'item', value: {key: 'a'}, index: 0, level: 0, hasChildNodes: false, parentKey: null, textValue: 'A'},
            ],
            selectionMode: () => 'multiple',
          } as any)
          const {gridProps} = useGridList({'aria-label': 'Items'} as any, state as any, listRef)
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    await nextTick()
    const grid = wrapper.get('[role="grid"]')
    expect(grid.attributes('aria-multiselectable')).toBe('true')
    expect(grid.attributes('aria-label')).toBe('Items')
  })

  it('keeps an empty grid tabbable', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => [],
            selectionMode: () => 'none',
          } as any)
          const {gridProps} = useGridList({'aria-label': 'Empty'} as any, state as any, listRef)
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('tabindex')).toBe('0')
  })

  it('clears selection on Escape', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => [
              {key: 'a', type: 'item', value: {key: 'a'}, index: 0, level: 0, hasChildNodes: false, parentKey: null, textValue: 'A'},
              {key: 'b', type: 'item', value: {key: 'b'}, index: 1, level: 0, hasChildNodes: false, parentKey: null, textValue: 'B'},
            ],
            selectionMode: () => 'multiple',
            defaultSelectedKeys: () => new Set(['a', 'b']),
          } as any)
          const {gridProps} = useGridList({'aria-label': 'Items'} as any, state as any, listRef)
          ;(globalThis as any).__gridState = state
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    await nextTick()
    const state = (globalThis as any).__gridState
    expect(state.selectionManager.selectedKeys.size).toBe(2)
    dispatchKey(wrapper.get('[role="grid"]').element, 'keydown', {key: 'Escape'})
    await nextTick()
    expect(state.selectionManager.selectedKeys.size).toBe(0)
  })

  it('exports section and selection checkbox helpers', () => {
    expect(typeof useGridListItem).toBe('function')
    expect(typeof useGridListSection).toBe('function')
    expect(typeof useGridListSelectionCheckbox).toBe('function')
  })
})
