import {defineComponent, h, inject, nextTick, provide, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {dispatchKey, dispatchPointer} from '../../../../test/dom-events'
import {
  Checkbox,
  DEFAULT_SLOT,
  GridList,
  GridListContext,
  GridListHeader,
  GridListHeaderContext,
  GridListItem,
  GridListLoadMoreItem,
  GridListSection,
  ListBox,
  ListStateContext,
} from 'vue-aria-components'

function mountInDoc(component: any, options: any = {}) {
  return mount(component, {attachTo: document.body, ...options})
}

async function press(el: Element) {
  dispatchPointer(el, 'pointerdown')
  dispatchPointer(el, 'pointerup')
  dispatchPointer(el, 'click')
  await nextTick()
}

describe('GridList', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('exports Symbol.for context identity across root and subpath', async () => {
    const root = await import('vue-aria-components')
    const sub = await import('vue-aria-components/GridList')
    expect(root.GridListContext).toBe(Symbol.for('vue-aria-components.GridListContext'))
    expect(root.GridListHeaderContext).toBe(Symbol.for('vue-aria-components.GridListHeaderContext'))
    expect(sub.GridListContext).toBe(root.GridListContext)
    expect(sub.GridListHeaderContext).toBe(root.GridListHeaderContext)
    expect(sub.ListStateContext).toBe(root.ListStateContext)
    expect(sub.ListStateContext).toBe(ListStateContext)
    expect(sub).not.toHaveProperty('DEFAULT_SLOT')
    expect(sub).not.toHaveProperty('SelectionIndicator')
    expect(DEFAULT_SLOT).toBe(Symbol.for('vue-aria-components.DEFAULT_SLOT'))
    // ListStateContext reuses ListBox identity via shared Symbol.for registry key
    expect(ListStateContext).toBe(Symbol.for('vue-aria-components.ListStateContext'))
    expect(ListStateContext).toBe((await import('vue-aria-components/ListBox')).ListStateContext)
  })

  it('renders grid / row / gridcell with default classes and boolean data attrs', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(GridList, {'aria-label': 'Animals', selectionMode: 'single'}, () => [
            h(GridListItem, {id: 'cat'}, () => 'Cat'),
            h(GridListItem, {id: 'dog'}, () => 'Dog'),
          ]),
      }),
    )
    await nextTick()
    const grid = wrapper.get('[role="grid"]')
    expect(grid.classes()).toContain('react-aria-GridList')
    expect(grid.attributes('data-empty')).toBeUndefined()
    expect(grid.attributes('data-rac')).toBeUndefined()
    const rows = wrapper.findAll('[role="row"]')
    expect(rows).toHaveLength(2)
    expect(rows[0].classes()).toContain('react-aria-GridListItem')
    expect(wrapper.findAll('[role="gridcell"]')).toHaveLength(2)
    await press(rows[0].element)
    expect(rows[0].attributes('data-selected')).toBe('true')
    expect(rows[0].attributes('data-selection-mode')).toBe('single')
  })

  it('supports controlled and uncontrolled selection', async () => {
    const Controlled = defineComponent({
      setup() {
        const selected = ref(new Set(['cat']))
        return () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'single',
              selectedKeys: selected.value,
              onSelectionchange: (s: any) => {
                selected.value = s
              },
            },
            () => [
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
              h(GridListItem, {id: 'dog'}, () => 'Dog'),
            ],
          )
      },
    })
    const cw = mountInDoc(Controlled)
    await nextTick()
    expect(cw.findAll('[role="row"]')[0].attributes('data-selected')).toBe('true')

    const uw = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'single',
              defaultSelectedKeys: new Set(['dog']),
            },
            () => [
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
              h(GridListItem, {id: 'dog'}, () => 'Dog'),
            ],
          ),
      }),
    )
    await nextTick()
    expect(uw.findAll('[role="row"]')[1].attributes('data-selected')).toBe('true')
  })

  it('supports multiple selection and selectionBehavior replace', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'multiple',
              selectionBehavior: 'toggle',
              onSelectionchange: (s: any) => changes.push(s),
            },
            () => [
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
              h(GridListItem, {id: 'dog'}, () => 'Dog'),
            ],
          ),
      }),
    )
    await nextTick()
    const [cat, dog] = wrapper.findAll('[role="row"]')
    await press(cat.element)
    await press(dog.element)
    const sel = changes[changes.length - 1] as Set<any>
    expect(sel.has('cat')).toBe(true)
    expect(sel.has('dog')).toBe(true)

    const replaceChanges: any[] = []
    const rw = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'single',
              selectionBehavior: 'replace',
              onSelectionchange: (s: any) => replaceChanges.push(s),
            },
            () => [
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
              h(GridListItem, {id: 'dog'}, () => 'Dog'),
            ],
          ),
      }),
    )
    await nextTick()
    const rows = rw.findAll('[role="row"]')
    await press(rows[0].element)
    await press(rows[1].element)
    const last = replaceChanges[replaceChanges.length - 1] as Set<any>
    expect(last.has('dog')).toBe(true)
    expect(last.has('cat')).toBe(false)
  })

  it('skips disabled items and supports onAction', async () => {
    const actions: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'single',
              disabledKeys: new Set(['dog']),
              onAction: (k: any) => actions.push(k),
            },
            () => [
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
              h(GridListItem, {id: 'dog'}, () => 'Dog'),
            ],
          ),
      }),
    )
    await nextTick()
    const [cat, dog] = wrapper.findAll('[role="row"]')
    await press(dog.element)
    expect(dog.attributes('data-selected')).toBeUndefined()
    await press(cat.element)
    expect(actions).toContain('cat')
  })

  it('clears selection on Escape', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'multiple',
              defaultSelectedKeys: new Set(['cat', 'dog']),
              onSelectionchange: (s: any) => changes.push(s),
            },
            () => [
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
              h(GridListItem, {id: 'dog'}, () => 'Dog'),
            ],
          ),
      }),
    )
    await nextTick()
    const grid = wrapper.get('[role="grid"]')
    dispatchKey(grid.element, 'keydown', {key: 'Escape'})
    await nextTick()
    expect(changes.at(-1)?.size ?? 0).toBe(0)
  })

  it('navigates with arrows, Home, End, and typeahead', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(GridList, {'aria-label': 'Animals', selectionMode: 'single'}, () => [
            h(GridListItem, {id: 'cat', textValue: 'Cat'}, () => 'Cat'),
            h(GridListItem, {id: 'dog', textValue: 'Dog'}, () => 'Dog'),
            h(GridListItem, {id: 'emu', textValue: 'Emu'}, () => 'Emu'),
          ]),
      }),
    )
    await nextTick()
    const grid = wrapper.get('[role="grid"]')
    const rows = wrapper.findAll('[role="row"]')
    ;(rows[0].element as HTMLElement).focus()
    dispatchKey(grid.element, 'keydown', {key: 'ArrowDown'})
    await nextTick()
    expect(document.activeElement).toBe(rows[1].element)
    dispatchKey(grid.element, 'keydown', {key: 'End'})
    await nextTick()
    expect(document.activeElement).toBe(rows[2].element)
    dispatchKey(grid.element, 'keydown', {key: 'Home'})
    await nextTick()
    expect(document.activeElement).toBe(rows[0].element)
    dispatchKey(grid.element, 'keydown', {key: 'd'})
    await nextTick()
    expect(document.activeElement).toBe(rows[1].element)
  })

  it('keeps empty list tabbable', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () => h(GridList, {'aria-label': 'Empty'}),
      }),
    )
    await nextTick()
    const grid = wrapper.get('[role="grid"]')
    expect(grid.attributes('tabindex')).toBe('0')
    expect(grid.attributes('data-empty')).toBe('true')
  })

  it('supports keyboardNavigationBehavior arrow and tab', async () => {
    const arrow = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {'aria-label': 'Arrow', keyboardNavigationBehavior: 'arrow', selectionMode: 'none'},
            () => [
              h(GridListItem, {id: 'a'}, () => [
                h('button', {type: 'button'}, 'One'),
                h('button', {type: 'button'}, 'Two'),
              ]),
            ],
          ),
      }),
    )
    await nextTick()
    expect(arrow.find('[role="grid"]').exists()).toBe(true)

    const tab = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {'aria-label': 'Tab', keyboardNavigationBehavior: 'tab', selectionMode: 'none'},
            () => [
              h(GridListItem, {id: 'a', focusMode: 'child'}, () => [
                h('button', {type: 'button'}, 'One'),
                h('button', {type: 'button'}, 'Two'),
              ]),
            ],
          ),
      }),
    )
    await nextTick()
    expect(tab.find('[role="grid"]').exists()).toBe(true)
    expect(tab.findAll('button')).toHaveLength(2)
  })

  it('renders sections and headers', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(GridList, {'aria-label': 'Grouped'}, () => [
            h(GridListSection, {'aria-label': 'Pets'}, () => [
              h(GridListHeader, {}, () => 'Pets'),
              h(GridListItem, {id: 'cat'}, () => 'Cat'),
            ]),
          ]),
      }),
    )
    await nextTick()
    expect(wrapper.find('.react-aria-GridListSection').exists()).toBe(true)
    expect(wrapper.get('.react-aria-GridListHeader').text()).toContain('Pets')
    expect(wrapper.find('[role="rowgroup"]').exists()).toBe(true)
    expect(wrapper.find('[role="rowheader"]').exists()).toBe(true)
  })

  it('wires selection checkbox through Checkbox slot=selection', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Animals',
              selectionMode: 'multiple',
              onSelectionchange: (s: any) => changes.push(s),
            },
            () => [
              h(GridListItem, {id: 'cat', textValue: 'Cat'}, () => [
                h(Checkbox, {slot: 'selection'}),
                'Cat',
              ]),
            ],
          ),
      }),
    )
    await nextTick()
    const input = wrapper.find('input[type="checkbox"]')
    expect(input.exists()).toBe(true)
    expect(input.attributes('aria-label')).toBe('Select')
    expect(input.attributes('aria-labelledby')).toBeTruthy()
    // Native click on the visually-hidden input (pointer helpers target row press).
    await input.trigger('click')
    await nextTick()
    expect(changes.at(-1)?.has('cat')).toBe(true)
    expect(wrapper.get('[role="row"]').attributes('data-selected')).toBe('true')
  })

  it('renders href items as native <a> and respects linkBehavior', async () => {
    const actions: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Links',
              selectionMode: 'single',
              linkBehavior: 'action',
              onAction: (k: any) => actions.push(k),
            },
            () => [
              h(GridListItem, {id: 'home', href: '/home', textValue: 'Home'}, () => 'Home'),
              h(
                GridListItem,
                {id: 'about', href: '/about', target: '_blank', rel: 'noopener', textValue: 'About'},
                () => 'About',
              ),
            ],
          ),
      }),
    )
    await nextTick()
    const links = wrapper.findAll('a')
    expect(links).toHaveLength(2)
    expect(links[0].attributes('href')).toBe('/home')
    expect(links[1].attributes('href')).toBe('/about')
    expect(links[1].attributes('target')).toBe('_blank')
    expect(links[1].attributes('rel')).toBe('noopener')
    await press(links[0].element)
    expect(actions).toContain('home')
  })

  it('supports dynamic labels and context override', async () => {
    const label = ref('First')
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          provide(GridListContext, {'aria-label': 'From context', className: 'from-ctx'})
          return () =>
            h(GridList, {'aria-label': label.value}, () => [
              h(GridListItem, {id: 'a'}, () => 'A'),
            ])
        },
      }),
    )
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('First')
    label.value = 'Second'
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('Second')

    const ctxOnly = mountInDoc(
      defineComponent({
        setup() {
          provide(GridListContext, {'aria-label': 'From context', className: 'from-ctx'})
          return () => h(GridList, {}, () => [h(GridListItem, {id: 'a'}, () => 'A')])
        },
      }),
    )
    await nextTick()
    expect(ctxOnly.get('[role="grid"]').attributes('aria-label')).toBe('From context')
    expect(ctxOnly.get('[role="grid"]').classes()).toContain('from-ctx')
  })

  it('opts out of props context with slot=null', async () => {
    const slot = ref<string | null | undefined>(undefined)
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          provide(GridListContext, {
            slots: {
              [DEFAULT_SLOT]: {'aria-label': 'Default', className: 'deflt'},
            },
          })
          return () =>
            h(GridList, {slot: slot.value as any, 'aria-label': 'Local'}, () => [
              h(GridListItem, {id: 'a'}, () => 'A'),
            ])
        },
      }),
    )
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('Local')
    slot.value = null
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('Local')
    expect(wrapper.get('[role="grid"]').classes()).not.toContain('deflt')
  })

  it('preserves empty className and supports style callbacks', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            GridList,
            {
              'aria-label': 'Styled',
              className: '',
              style: ({isEmpty}: any) => ({opacity: isEmpty ? 0.5 : 1}),
            },
            () => [h(GridListItem, {id: 'a', className: ''}, () => 'A')],
          ),
      }),
    )
    await nextTick()
    expect((wrapper.get('[role="grid"]').element as HTMLElement).className).toBe('')
    expect((wrapper.get('[role="grid"]').element as HTMLElement).style.opacity).toBe('1')
  })

  it('renders LoadMore sentinel and fires onLoadMore via IntersectionObserver', async () => {
    const loadMore = vi.fn()
    let observerCallback: ((entries: Array<{isIntersecting: boolean}>) => void) | null = null
    class FakeIO {
      constructor(cb: (entries: Array<{isIntersecting: boolean}>) => void) {
        observerCallback = cb
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
      root = null
      rootMargin = ''
      thresholds = []
    }
    vi.stubGlobal('IntersectionObserver', FakeIO)

    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(GridList, {'aria-label': 'More'}, () => [
            h(GridListItem, {id: 'a'}, () => 'A'),
            h(
              GridListLoadMoreItem,
              {isLoading: true, onLoadMore: loadMore},
              () => 'Loading…',
            ),
          ]),
      }),
    )
    await nextTick()
    expect(wrapper.find('[data-testid="loadMoreSentinel"]').exists()).toBe(true)
    expect(wrapper.get('.react-aria-GridListLoadingIndicator').text()).toContain('Loading')
    const cb = observerCallback as ((entries: Array<{isIntersecting: boolean}>) => void) | null
    cb?.([{isIntersecting: true}])
    expect(loadMore).toHaveBeenCalled()
  })

  it('does not break ListBox when coexisting', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h('div', {}, [
            h(ListBox, {'aria-label': 'List'}, () => [h('div')]),
            h(GridList, {'aria-label': 'Grid'}, () => [
              h(GridListItem, {id: 'a'}, () => 'A'),
            ]),
          ]),
      }),
    )
    await nextTick()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true)
    expect(wrapper.find('[role="grid"]').exists()).toBe(true)
  })
})
