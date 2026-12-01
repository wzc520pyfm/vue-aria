import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {
  I18nProvider,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  TabsContext,
} from 'vue-aria-components'
import * as tabsSubpath from 'vue-aria-components/Tabs'
import * as root from 'vue-aria-components'

function mountInDoc(comp: any, props: Record<string, any> = {}, slots: Record<string, any> = {}) {
  return mount(comp, {props, slots, attachTo: document.body})
}

describe('Tabs', () => {
  it('exports root and Tabs subpath surfaces with shared Symbol.for contexts', () => {
    expect(root.Tabs).toBeTruthy()
    expect(root.TabList).toBeTruthy()
    expect(root.Tab).toBeTruthy()
    expect(root.TabPanel).toBeTruthy()
    expect(root.TabPanels).toBeTruthy()
    expect(root.TabsContext).toBe(Symbol.for('vue-aria-components.TabsContext'))
    expect(root.TabListStateContext).toBe(Symbol.for('vue-aria-components.TabListStateContext'))
    expect(tabsSubpath.TabsContext).toBe(root.TabsContext)
    expect(tabsSubpath.TabListStateContext).toBe(root.TabListStateContext)
    expect(tabsSubpath.Tabs).toBeTruthy()
    expect(tabsSubpath).not.toHaveProperty('SelectionIndicator')
    expect(tabsSubpath).not.toHaveProperty('SelectionIndicatorProps')
    expect(tabsSubpath).not.toHaveProperty('DEFAULT_SLOT')
  })

  it('selects the first tab by default and pairs Tab / TabPanel by id', async () => {
    const w = mountInDoc(
      defineComponent({
        components: {Tabs, TabList, Tab, TabPanel},
        setup: () => () =>
          h(Tabs, {'aria-label': 'Demo'}, () => [
            h(TabList, {}, () => [
              h(Tab, {id: 'one'}, () => 'One'),
              h(Tab, {id: 'two'}, () => 'Two'),
            ]),
            h(TabPanel, {id: 'one'}, () => 'Panel one'),
            h(TabPanel, {id: 'two'}, () => 'Panel two'),
          ]),
      }),
    )
    await nextTick()
    const tabs = w.element.querySelectorAll('[role="tab"]')
    expect(tabs).toHaveLength(2)
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    expect(tabs[0].className).toContain('react-aria-Tab')
    expect((w.element as HTMLElement).className).toContain('react-aria-Tabs')
    expect(w.element.querySelector('.react-aria-TabList')).toBeTruthy()
    const panel = w.element.querySelector('[role="tabpanel"]') as HTMLElement
    expect(panel.textContent).toContain('Panel one')
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id)
    expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id)
    // Only selected panel mounted by default
    expect(w.element.querySelectorAll('[role="tabpanel"]')).toHaveLength(1)
    expect(w.element.getAttribute('data-rac')).toBeNull()
    w.unmount()
  })

  it('supports controlled selection and lowercase selectionchange', async () => {
    const selectedKey = ref<string | number>('two')
    const onChange = vi.fn((key: string | number) => {
      selectedKey.value = key
    })
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            Tabs,
            {
              'aria-label': 'Ctrl',
              selectedKey: selectedKey.value,
              onSelectionchange: onChange,
            },
            () => [
              h(TabList, {}, () => [
                h(Tab, {id: 'one'}, () => 'One'),
                h(Tab, {id: 'two'}, () => 'Two'),
              ]),
              h(TabPanel, {id: 'one'}, () => 'P1'),
              h(TabPanel, {id: 'two'}, () => 'P2'),
            ],
          ),
      }),
    )
    await nextTick()
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('Two')
    const first = w.element.querySelectorAll('[role="tab"]')[0] as HTMLElement
    first.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'mouse', button: 0}))
    first.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'mouse', button: 0}))
    await nextTick()
    expect(onChange).toHaveBeenCalledWith('one')
    w.unmount()
  })

  it('supports automatic keyboard selection, manual mode, vertical orientation, and RTL', async () => {
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(I18nProvider, {locale: 'en-US'}, () =>
            h(Tabs, {'aria-label': 'Keys', orientation: 'horizontal'}, () => [
              h(TabList, {}, () => [
                h(Tab, {id: 'a'}, () => 'A'),
                h(Tab, {id: 'b'}, () => 'B'),
                h(Tab, {id: 'c', isDisabled: true}, () => 'C'),
              ]),
              h(TabPanel, {id: 'a'}, () => 'PA'),
              h(TabPanel, {id: 'b'}, () => 'PB'),
              h(TabPanel, {id: 'c'}, () => 'PC'),
            ]),
          ),
      }),
    )
    await nextTick()
    const list = w.element.querySelector('[role="tablist"]') as HTMLElement
    expect(list.getAttribute('data-orientation')).toBe('horizontal')
    list.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))
    await nextTick()
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('B')
    // Skip disabled C and wrap to A
    list.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))
    await nextTick()
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('A')
    list.dispatchEvent(new KeyboardEvent('keydown', {key: 'End', bubbles: true}))
    await nextTick()
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('B')
    w.unmount()

    const manual = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Tabs, {'aria-label': 'Manual', keyboardActivation: 'manual'}, () => [
            h(TabList, {}, () => [
              h(Tab, {id: 'a'}, () => 'A'),
              h(Tab, {id: 'b'}, () => 'B'),
            ]),
            h(TabPanel, {id: 'a'}, () => 'PA'),
            h(TabPanel, {id: 'b'}, () => 'PB'),
          ]),
      }),
    )
    await nextTick()
    const mList = manual.element.querySelector('[role="tablist"]') as HTMLElement
    mList.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))
    await nextTick()
    expect((manual.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('A')
    manual.unmount()

    const rtl = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(I18nProvider, {locale: 'ar-AE'}, () =>
            h(Tabs, {'aria-label': 'RTL', orientation: 'vertical'}, () => [
              h(TabList, {}, () => [
                h(Tab, {id: 'a'}, () => 'A'),
                h(Tab, {id: 'b'}, () => 'B'),
              ]),
              h(TabPanel, {id: 'a'}, () => 'PA'),
              h(TabPanel, {id: 'b'}, () => 'PB'),
            ]),
          ),
      }),
    )
    await nextTick()
    const rList = rtl.element.querySelector('[role="tablist"]') as HTMLElement
    expect(rList.getAttribute('aria-orientation')).toBe('vertical')
    // ArrowLeft still advances in RTL (flip is independent of orientation)
    rList.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}))
    await nextTick()
    expect((rtl.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('B')
    rtl.unmount()
  })

  it('supports shouldForceMount + inert and nested Tabs isolation', async () => {
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Tabs, {'aria-label': 'Force'}, () => [
            h(TabList, {}, () => [
              h(Tab, {id: 'a'}, () => 'A'),
              h(Tab, {id: 'b'}, () => 'B'),
            ]),
            h(TabPanels, {}, () => [
              h(TabPanel, {id: 'a', shouldForceMount: true}, () => 'PA'),
              h(TabPanel, {id: 'b', shouldForceMount: true}, () => [
                'PB',
                h(Tabs, {'aria-label': 'Inner'}, () => [
                  h(TabList, {}, () => [
                    h(Tab, {id: 'x'}, () => 'X'),
                    h(Tab, {id: 'y'}, () => 'Y'),
                  ]),
                  h(TabPanel, {id: 'x'}, () => 'PX'),
                  h(TabPanel, {id: 'y'}, () => 'PY'),
                ]),
              ]),
            ]),
          ]),
      }),
    )
    await nextTick()
    // Force-mounted unselected panel is inert and has no tabpanel role merge
    const panels = w.element.querySelectorAll('.react-aria-TabPanel')
    expect(panels.length).toBeGreaterThanOrEqual(2)
    const inert = [...panels].find((p) => p.getAttribute('data-inert') === 'true')
    expect(inert).toBeTruthy()
    expect(inert!.hasAttribute('inert') || inert!.getAttribute('inert') != null).toBe(true)

    // Nested tabs: two tablists
    expect(w.element.querySelectorAll('[role="tablist"]')).toHaveLength(2)
    w.unmount()
  })

  it('renders native <a> for href tabs and selects on press up', async () => {
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Tabs, {'aria-label': 'Links'}, () => [
            h(TabList, {}, () => [
              h(Tab, {id: 'home', href: '/home'}, () => 'Home'),
              h(Tab, {id: 'about', href: '/about', target: '_blank', rel: 'noopener'}, () => 'About'),
            ]),
            h(TabPanel, {id: 'home'}, () => 'Home panel'),
            h(TabPanel, {id: 'about'}, () => 'About panel'),
          ]),
      }),
    )
    await nextTick()
    const link = w.element.querySelectorAll('a[role="tab"]')[1] as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('/about')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener')
    // mouse down should not select yet
    link.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'mouse', button: 0}))
    await nextTick()
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('Home')
    link.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'mouse', button: 0}))
    await nextTick()
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('About')
    w.unmount()
  })

  it('supports dynamic Collection items and keeps selection when adding tabs', async () => {
    const items = ref([
      {id: 'a', name: 'A'},
      {id: 'b', name: 'B'},
    ])
    const selectedKey = ref<string | number>('a')
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            Tabs,
            {
              'aria-label': 'Dyn',
              selectedKey: selectedKey.value,
              onSelectionchange: (k: string | number) => {
                selectedKey.value = k
              },
            },
            () => [
              h(TabList, {items: items.value}, {
                default: ({item}: any) => h(Tab, {id: item.id}, () => item.name),
              }),
              h(TabPanel, {id: 'a'}, () => 'PA'),
              h(TabPanel, {id: 'b'}, () => 'PB'),
              h(TabPanel, {id: 'c'}, () => 'PC'),
            ],
          ),
      }),
    )
    await nextTick()
    expect(w.element.querySelectorAll('[role="tab"]')).toHaveLength(2)
    items.value = [...items.value, {id: 'c', name: 'C'}]
    await nextTick()
    expect(selectedKey.value).toBe('a')
    expect(w.element.querySelectorAll('[role="tab"]')).toHaveLength(3)
    expect((w.element.querySelector('[aria-selected="true"]') as HTMLElement).textContent).toContain('A')
    const tabs = w.element.querySelectorAll('[role="tab"]')
    const last = tabs[2] as HTMLElement
    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))
    await nextTick()
    // Keyboard Enter selects via press path; also try pointer for robustness.
    if (selectedKey.value !== 'c') {
      last.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'mouse', button: 0}))
      last.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'mouse', button: 0}))
      await nextTick()
    }
    expect(selectedKey.value).toBe('c')
    expect((w.element.querySelector('[role="tabpanel"]') as HTMLElement).textContent).toContain('PC')
    w.unmount()
  })

  it('skips is-disabled tabs for default selection and names TabList via aria-label', async () => {
    const onPress = vi.fn()
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Tabs, {'aria-label': 'Disabled'}, () => [
            h(TabList, {'aria-label': 'Settings'}, () => [
              h(Tab, {id: 'a', 'is-disabled': true as any}, () => 'A'),
              h(Tab, {id: 'b', onPress}, () => 'B'),
            ]),
            h(TabPanel, {id: 'a'}, () => 'PA'),
            h(TabPanel, {id: 'b'}, () => 'PB'),
          ]),
      }),
    )
    await nextTick()
    const list = w.element.querySelector('[role="tablist"]') as HTMLElement
    expect(list.getAttribute('aria-label')).toBe('Settings')
    const tabs = w.element.querySelectorAll('[role="tab"]')
    expect(tabs[0].getAttribute('aria-disabled')).toBe('true')
    expect(tabs[1].getAttribute('aria-selected')).toBe('true')
    ;(tabs[1] as HTMLElement).dispatchEvent(
      new PointerEvent('pointerdown', {bubbles: true, pointerType: 'mouse', button: 0}),
    )
    ;(tabs[1] as HTMLElement).dispatchEvent(
      new PointerEvent('pointerup', {bubbles: true, pointerType: 'mouse', button: 0}),
    )
    await nextTick()
    expect(onPress).toHaveBeenCalled()
    w.unmount()
  })

  it('tolerates empty items arrays without throwing', async () => {
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Tabs, {'aria-label': 'EmptyItems'}, () => [
            h(TabList, {items: []}, {
              default: ({item}: any) => h(Tab, {id: item.id}, () => item.name),
            }),
          ]),
      }),
    )
    await nextTick()
    expect(w.element.querySelectorAll('[role="tab"]')).toHaveLength(0)
    w.unmount()
  })

  it('preserves empty className and degrades TabList without Tabs parent', async () => {
    const w = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Tabs, {'aria-label': 'Empty', className: ''}, () => [
            h(TabList, {className: ''}, () => [
              h(Tab, {id: 'a', className: ''}, () => 'A'),
            ]),
            h(TabPanel, {id: 'a', className: ''}, () => 'P'),
          ]),
      }),
    )
    await nextTick()
    expect((w.element as HTMLElement).className).toBe('')
    w.unmount()

    const alone = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TabList, {}, () => [h('span', {class: 'only'}, 'child')]),
      }),
    )
    await nextTick()
    expect(alone.element.querySelector('.only')).toBeTruthy()
    expect(alone.element.querySelector('[role="tablist"]')).toBeNull()
    alone.unmount()
  })

  it('supports slot=null opt-out of TabsContext', async () => {
    const {provide} = await import('vue')
    const ctxHost = mountInDoc(
      defineComponent({
        setup() {
          provide(TabsContext, {
            'aria-label': 'from-context',
            orientation: 'vertical',
          })
          return () =>
            h(Tabs, {slot: null, 'aria-label': 'local'}, () => [
              h(TabList, {}, () => [h(Tab, {id: 'a'}, () => 'A')]),
              h(TabPanel, {id: 'a'}, () => 'P'),
            ])
        },
      }),
    )
    await nextTick()
    const list = ctxHost.element.querySelector('[role="tablist"]') as HTMLElement
    expect(list.getAttribute('aria-orientation')).toBe('horizontal')
    ctxHost.unmount()
  })
})

