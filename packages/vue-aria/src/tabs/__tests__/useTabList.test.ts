import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {I18nProvider, useTab, useTabList, useTabPanel} from 'vue-aria'
import {ListCollection} from 'vue-stately/ListCollection'
import {useTabListState} from 'vue-stately/useTabListState'
import type {CollectionNode, Key} from 'vue-stately/useListState'

function nodes(keys: Key[]): CollectionNode<any>[] {
  return keys.map((key, index) => ({
    key,
    parentKey: null,
    type: 'item' as const,
    value: {key},
    props: {},
    index,
    level: 0,
    hasChildNodes: false,
    textValue: String(key),
  }))
}

describe('useTabList / useTab / useTabPanel', () => {
  it('wires tablist role, orientation, and clears tabIndex', async () => {
    const collection = new ListCollection(nodes(['one', 'two']))
    const listRef = ref<HTMLElement | null>(null)
    const Comp = defineComponent({
      setup() {
        const state = useTabListState({collection})
        const {tabListProps} = useTabList(
          {orientation: 'vertical', 'aria-label': 'Demo'},
          state,
          listRef,
        )
        return () => h('div', {...tabListProps, ref: listRef}, 'list')
      },
    })
    const w = mount(Comp, {attachTo: document.body})
    await nextTick()
    const el = w.element as HTMLElement
    expect(el.getAttribute('role')).toBe('tablist')
    expect(el.getAttribute('aria-orientation')).toBe('vertical')
    expect(el.getAttribute('tabindex')).toBeNull()
    expect(el.getAttribute('aria-label')).toBe('Demo')
    w.unmount()
  })

  it('generates paired tab / tabpanel ids and aria-controls only when selected', async () => {
    const collection = new ListCollection(nodes(['alpha', 'beta']))
    const Comp = defineComponent({
      setup() {
        const state = useTabListState({collection, defaultSelectedKey: 'alpha'})
        const listRef = ref<HTMLElement | null>(null)
        const tabRef = ref<HTMLElement | null>(null)
        const panelRef = ref<HTMLElement | null>(null)
        const {tabListProps} = useTabList({'aria-label': 'Tabs'}, state, listRef)
        const {tabProps} = useTab({key: 'alpha'}, state, tabRef)
        const {tabPanelProps} = useTabPanel({id: 'alpha'}, state, panelRef)
        return () =>
          h('div', [
            h('div', {...tabListProps, ref: listRef}, [
              h('div', {...tabProps, ref: tabRef}, 'A'),
            ]),
            h('div', {...tabPanelProps, ref: panelRef}, 'panel'),
          ])
      },
    })
    const w = mount(Comp, {attachTo: document.body})
    await nextTick()
    const tab = w.element.querySelector('[role="tab"]') as HTMLElement
    const panel = w.element.querySelector('[role="tabpanel"]') as HTMLElement
    expect(tab.getAttribute('aria-selected')).toBe('true')
    expect(tab.id).toMatch(/-tab-alpha$/)
    expect(tab.getAttribute('aria-controls')).toBe(panel.id)
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
    expect(panel.getAttribute('tabindex')).toBe('0')
    w.unmount()
  })

  it('moves selection with arrows in automatic mode and respects RTL left/right', async () => {
    const collection = new ListCollection(nodes(['a', 'b', 'c']))
    let stateApi: ReturnType<typeof useTabListState> | null = null
    const Inner = defineComponent({
      setup() {
        const state = useTabListState({collection, defaultSelectedKey: 'a'})
        stateApi = state
        const listRef = ref<HTMLElement | null>(null)
        const {tabListProps} = useTabList(
          {orientation: 'horizontal', keyboardActivation: 'automatic', 'aria-label': 'T'},
          state,
          listRef,
        )
        const tabRefs = ['a', 'b', 'c'].map(() => ref<HTMLElement | null>(null))
        const tabArias = ['a', 'b', 'c'].map((key, i) => useTab({key}, state, tabRefs[i]))
        return () =>
          h(
            'div',
            {...tabListProps, ref: listRef},
            tabArias.map((aria, i) => h('div', {...aria.tabProps, ref: tabRefs[i]}, ['a', 'b', 'c'][i])),
          )
      },
    })
    const w = mount(
      defineComponent({
        setup: () => () => h(I18nProvider, {locale: 'ar-AE'}, () => h(Inner)),
      }),
      {attachTo: document.body},
    )
    await nextTick()
    const list = w.element.querySelector('[role="tablist"]') as HTMLElement
    const tabA = w.element.querySelector('[role="tab"]') as HTMLElement
    tabA.focus()
    await nextTick()
    // In RTL, ArrowLeft moves to the next tab.
    list.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}))
    await nextTick()
    expect(stateApi!.selectedKey).toBe('b')
    w.unmount()
  })

  it('manual activation moves focus without selecting until Space/Enter', async () => {
    const collection = new ListCollection(nodes(['a', 'b']))
    let stateApi: ReturnType<typeof useTabListState> | null = null
    let listEl: HTMLElement | null = null
    const Comp = defineComponent({
      setup() {
        const state = useTabListState({collection, defaultSelectedKey: 'a'})
        stateApi = state
        const listRef = ref<HTMLElement | null>(null)
        const {tabListProps} = useTabList(
          {keyboardActivation: 'manual', 'aria-label': 'T'},
          state,
          listRef,
        )
        const tabRefs = ['a', 'b'].map(() => ref<HTMLElement | null>(null))
        const tabArias = ['a', 'b'].map((key, i) => useTab({key}, state, tabRefs[i]))
        return () => {
          const props: Record<string, any> = {
            role: tabListProps.role,
            'aria-label': tabListProps['aria-label'],
            'aria-orientation': tabListProps['aria-orientation'],
            tabIndex: tabListProps.tabIndex,
            onKeydown: tabListProps.onKeydown,
            onKeyDown: tabListProps.onKeyDown,
            onFocus: tabListProps.onFocus,
            onFocusout: tabListProps.onFocusout,
            onFocusOut: tabListProps.onFocusOut,
            ref: (el: any) => {
              listRef.value = el
              listEl = el
            },
          }
          return h(
            'div',
            props,
            tabArias.map((aria, i) =>
              h('div', {
                ...aria.tabProps,
                ref: tabRefs[i],
                'aria-selected': aria.isSelected.value,
                tabIndex: aria.tabProps.tabIndex,
              }, ['a', 'b'][i]),
            ),
          )
        }
      },
    })
    const w = mount(Comp, {attachTo: document.body})
    await nextTick()
    expect(listEl).toBeTruthy()
    const tabA = w.element.querySelector('[role="tab"]') as HTMLElement
    tabA.focus()
    await nextTick()
    listEl!.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))
    await nextTick()
    expect(stateApi!.selectedKey).toBe('a')
    expect(stateApi!.selectionManager.focusedKey).toBe('b')
    const tabB = w.element.querySelectorAll('[role="tab"]')[1] as HTMLElement
    tabB.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))
    await nextTick()
    // press start on keyboard selects
    expect(stateApi!.selectedKey).toBe('b')
    w.unmount()
  })
})


