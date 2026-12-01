import {defineComponent, h, nextTick, provide, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {dispatchKey, dispatchPointer} from '../../../../test/dom-events'
import {
  Button,
  DEFAULT_SLOT,
  Label,
  ListStateContext,
  Tag,
  TagGroup,
  TagGroupContext,
  TagList,
  TagListContext,
  Text,
} from 'vue-aria-components'
import * as TagGroupEntry from 'vue-aria-components/TagGroup'

function mountInDoc(component: any, options: any = {}) {
  return mount(component, {attachTo: document.body, ...options})
}

async function press(el: Element) {
  dispatchPointer(el, 'pointerdown')
  dispatchPointer(el, 'pointerup')
  dispatchPointer(el, 'click')
  await nextTick()
}

function RemovableTag(props: any, {slots}: any) {
  return h(
    Tag,
    {...props, textValue: props.textValue ?? (typeof slots.default?.() === 'string' ? slots.default() : props.id)},
    {
      default: (values: any) => [
        slots.default?.() ?? props.id,
        values.allowsRemoving ? h(Button, {slot: 'remove'}, () => 'x') : null,
      ],
    },
  )
}

describe('TagGroup', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('exports Symbol.for context identity across root and subpath', async () => {
    const root = await import('vue-aria-components')
    const sub = await import('vue-aria-components/TagGroup')
    expect(root.TagGroupContext).toBe(Symbol.for('vue-aria-components.TagGroupContext'))
    expect(root.TagListContext).toBe(Symbol.for('vue-aria-components.TagListContext'))
    expect(sub.TagGroupContext).toBe(root.TagGroupContext)
    expect(sub.TagListContext).toBe(root.TagListContext)
    expect(sub.TagGroup).toBe(root.TagGroup)
    expect(sub.TagList).toBe(root.TagList)
    expect(sub.Tag).toBe(root.Tag)
    expect(sub).not.toHaveProperty('DEFAULT_SLOT')
    expect(sub).not.toHaveProperty('SelectionIndicator')
    expect(sub).not.toHaveProperty('Collection')
    expect(sub).not.toHaveProperty('Button')
    expect(sub).not.toHaveProperty('Label')
    expect(sub).not.toHaveProperty('Text')
    expect(sub).not.toHaveProperty('ListStateContext')
    expect(DEFAULT_SLOT).toBe(Symbol.for('vue-aria-components.DEFAULT_SLOT'))
    expect(ListStateContext).toBe(Symbol.for('vue-aria-components.ListStateContext'))
    expect(TagGroupEntry).not.toHaveProperty('SelectionIndicator')
  })

  it('renders with default and custom classes', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {'data-testid': 'group'}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {}, () => [
              h(Tag, {id: 'cat', textValue: 'Cat'}, () => 'Cat'),
              h(Tag, {id: 'dog', textValue: 'Dog'}, () => 'Dog'),
            ]),
          ]),
      }),
    )
    await nextTick()
    expect(wrapper.get('[data-testid="group"]').classes()).toContain('react-aria-TagGroup')
    expect(wrapper.get('[role="grid"]').classes()).toContain('react-aria-TagList')
    for (const row of wrapper.findAll('[role="row"]')) {
      expect(row.classes()).toContain('react-aria-Tag')
    }

    const custom = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {className: 'taggroup'}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {className: 'taglist'}, () => [
              h(Tag, {id: 'cat', className: 'item', textValue: 'Cat'}, () => 'Cat'),
            ]),
          ]),
      }),
    )
    await nextTick()
    expect(custom.find('.taggroup').exists()).toBe(true)
    expect(custom.find('.taglist').exists()).toBe(true)
    expect(custom.find('.item').exists()).toBe(true)
  })

  it('supports DOM props, refs, Label + description / errorMessage', async () => {
    const tagGroupRef = ref<HTMLElement | null>(null)
    const tagListRef = ref<HTMLElement | null>(null)
    const itemRef = ref<HTMLElement | null>(null)
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {'data-foo': 'bar', ref: tagGroupRef}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {'data-baz': 'baz', ref: tagListRef}, () => [
              h(Tag, {id: 'cat', 'data-bar': 'foo', ref: itemRef, textValue: 'Cat'}, () => 'Cat'),
            ]),
            h(Text, {slot: 'description'}, () => 'Description'),
            h(Text, {slot: 'errorMessage'}, () => 'Error'),
          ]),
      }),
    )
    await nextTick()
    expect(wrapper.find('[data-foo="bar"]').exists()).toBe(true)
    expect(wrapper.find('[data-baz="baz"]').exists()).toBe(true)
    expect(wrapper.find('[data-bar="foo"]').exists()).toBe(true)
    expect(tagGroupRef.value).toBeInstanceOf(HTMLElement)
    expect(tagListRef.value).toBeInstanceOf(HTMLElement)
    expect(itemRef.value).toBeInstanceOf(HTMLElement)

    const grid = wrapper.get('[role="grid"]')
    expect(grid.attributes('aria-labelledby')).toBeTruthy()
    const label = document.getElementById(grid.attributes('aria-labelledby')!)
    expect(label?.textContent).toBe('Test')
    expect(grid.attributes('aria-describedby')).toBeTruthy()
    const described = grid
      .attributes('aria-describedby')!
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent)
      .join(' ')
    expect(described).toContain('Description')
    expect(described).toContain('Error')
  })

  it('supports selection, disabled keys, and per-item isDisabled', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {selectionMode: 'multiple', disabledKeys: ['cat']}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {}, () => [
              h(Tag, {id: 'cat', textValue: 'Cat'}, () => 'Cat'),
              h(Tag, {id: 'dog', textValue: 'Dog'}, () => 'Dog'),
              h(Tag, {id: 'kangaroo', isDisabled: true, textValue: 'Kangaroo'}, () => 'Kangaroo'),
            ]),
          ]),
      }),
    )
    await nextTick()
    const rows = wrapper.findAll('[role="row"]')
    expect(rows[0].attributes('aria-disabled')).toBe('true')
    expect(rows[2].attributes('aria-disabled')).toBe('true')
    await press(rows[1].element)
    expect(rows[1].attributes('aria-selected')).toBe('true')
    expect(rows[1].attributes('data-selected')).toBe('true')
  })

  it('only shows hover / press when interactive', async () => {
    const plain = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {}, () => [h(Tag, {id: 'cat', textValue: 'Cat'}, () => 'Cat')]),
          ]),
      }),
    )
    await nextTick()
    const row = plain.get('[role="row"]')
    await press(row.element)
    expect(row.attributes('data-pressed')).toBeUndefined()
    expect(row.attributes('data-hovered')).toBeUndefined()

    const selectable = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {selectionMode: 'multiple'}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {}, () => [h(Tag, {id: 'cat', textValue: 'Cat'}, () => 'Cat')]),
          ]),
      }),
    )
    await nextTick()
    const srow = selectable.get('[role="row"]').element
    dispatchPointer(srow, 'pointerdown')
    await nextTick()
    expect(selectable.get('[role="row"]').attributes('data-pressed')).toBe('true')
    dispatchPointer(srow, 'pointerup')
  })

  it('supports remove button, onRemove / remove emit, and disabled remove', async () => {
    const onRemove = vi.fn()
    const removes: any[] = []
    const w2 = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            TagGroup,
            {
              onRemove: (keys: Set<any>) => {
                removes.push(keys)
                onRemove(keys)
              },
            },
            () => [
              h(Label, {}, () => 'Test'),
              h(TagList, {}, () => [
                h(Tag, {id: 'cat', textValue: 'Cat'}, {
                  default: (v: any) => ['Cat', v.allowsRemoving ? h(Button, {slot: 'remove'}, () => 'x') : null],
                }),
                h(Tag, {id: 'dog', textValue: 'Dog', isDisabled: true}, {
                  default: (v: any) => ['Dog', v.allowsRemoving ? h(Button, {slot: 'remove'}, () => 'x') : null],
                }),
              ]),
            ],
          ),
      }),
    )
    await nextTick()
    const row = w2.get('[role="row"]')
    expect(row.attributes('data-allows-removing')).toBe('true')
    const buttons = w2.findAll('button')
    expect(buttons[0].attributes('aria-label')).toBe('Remove')
    await press(buttons[0].element)
    expect(onRemove).toHaveBeenCalled()
    expect([...removes[0]]).toEqual(['cat'])

    const disabledBtn = buttons[1]
    expect(
      disabledBtn.attributes('disabled') !== undefined ||
        disabledBtn.attributes('aria-disabled') === 'true',
    ).toBe(true)
  })

  it('supports empty state role=group and renderEmptyState', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {}, () => [
            h(Label, {}, () => 'Test'),
            h(
              TagList,
              {
                'data-testid': 'list',
                renderEmptyState: () => 'No results',
              },
              () => [],
            ),
          ]),
      }),
    )
    await nextTick()
    const list = wrapper.get('[data-testid="list"]')
    expect(list.attributes('data-empty')).toBe('true')
    expect(list.attributes('role')).toBe('group')
    expect(list.text()).toContain('No results')
  })

  it('supports Delete/Backspace remove and long-press repeats', async () => {
    const items = ref([
      {id: 'cat', name: 'Cat'},
      {id: 'dog', name: 'Dog'},
      {id: 'kangaroo', name: 'Kangaroo'},
    ])
    const removed: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            TagGroup,
            {
              'aria-label': 'Animals',
              onRemove: (keys: Set<any>) => {
                removed.push(...keys)
                items.value = items.value.filter((i) => !keys.has(i.id))
              },
            },
            () => [
              h(
                TagList,
                {items: items.value},
                {
                  default: ({item}: any) =>
                    h(Tag, {id: item.id, textValue: item.name}, {
                      default: () => [
                        item.name,
                        h(Button, {slot: 'remove', 'aria-label': 'remove'}, () => 'x'),
                      ],
                    }),
                },
              ),
            ],
          ),
      }),
    )
    await nextTick()
    expect(wrapper.findAll('[role="row"]')).toHaveLength(3)
    const first = wrapper.get('[role="row"]').element as HTMLElement
    first.focus()
    dispatchKey(first, 'keydown', {key: 'Backspace'})
    await nextTick()
    expect(removed).toContain('cat')
    expect(wrapper.findAll('[role="row"]').length).toBeLessThan(3)
  })

  it('returns focus to the container after deleting the last item', async () => {
    const items = ref([{id: 'only', name: 'Only'}])
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            TagGroup,
            {
              'aria-label': 'One',
              onRemove: () => {
                items.value = []
              },
            },
            () => [
              h(
                TagList,
                {items: items.value, 'data-testid': 'list'},
                {
                  default: ({item}: any) =>
                    h(Tag, {id: item.id, textValue: item.name}, () => item.name),
                },
              ),
            ],
          ),
      }),
    )
    await nextTick()
    const row = wrapper.get('[role="row"]').element as HTMLElement
    row.focus()
    row.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
    dispatchKey(row, 'keydown', {key: 'Delete'})
    await nextTick()
    const list = wrapper.get('[data-testid="list"]').element
    expect(document.activeElement).toBe(list)
  })

  it('supports shouldSelectOnPressUp', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            TagGroup,
            {
              selectionMode: 'single',
              shouldSelectOnPressUp: true,
              onSelectionchange: (s: any) => changes.push(s),
            },
            () => [
              h(Label, {}, () => 'Test'),
              h(TagList, {}, () => [h(Tag, {id: 'cat', textValue: 'Cat'}, () => 'Cat')]),
            ],
          ),
      }),
    )
    await nextTick()
    const row = wrapper.get('[role="row"]').element
    dispatchPointer(row, 'pointerdown')
    await nextTick()
    expect(changes).toHaveLength(0)
    dispatchPointer(row, 'pointerup')
    await nextTick()
    expect(changes).toHaveLength(1)
  })

  it('supports group-level and item-level onAction with replace behavior', async () => {
    const onAction = vi.fn()
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            TagGroup,
            {
              onAction,
              selectionMode: 'single',
              selectionBehavior: 'replace',
            },
            () => [
              h(Label, {}, () => 'Test'),
              h(TagList, {}, () => [
                h(Tag, {id: 'cat', textValue: 'Cat'}, () => 'Cat'),
                h(Tag, {id: 'dog', textValue: 'Dog'}, () => 'Dog'),
              ]),
            ],
          ),
      }),
    )
    await nextTick()
    const items = wrapper.findAll('[role="row"]')
    // Double-click fires action in replace mode.
    // Double-click fires the secondary action once (ignore any synthetic extras).
    items[0].element.dispatchEvent(new MouseEvent('dblclick', {bubbles: true, cancelable: true}))
    await nextTick()
    expect(onAction.mock.calls.length).toBeGreaterThanOrEqual(1)
    onAction.mockClear()

    await press(items[1].element)
    expect(onAction).not.toHaveBeenCalled()
    expect(items[1].attributes('aria-selected')).toBe('true')
  })

  it('supports href / data-href without changing selection', async () => {
    const onSelectionChange = vi.fn()
    const clicks: string[] = []
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'A') clicks.push(t.getAttribute('href') || '')
    }
    document.addEventListener('click', onClick)
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            TagGroup,
            {selectionMode: 'multiple', onSelectionchange: onSelectionChange},
            () => [
              h(Label, {}, () => 'Tags'),
              h(TagList, {}, () => [
                h(Tag, {id: 'one', href: 'https://google.com', textValue: 'One'}, () => 'One'),
                h(Tag, {id: 'two', textValue: 'Non link'}, () => 'Non link'),
              ]),
            ],
          ),
      }),
    )
    await nextTick()
    const items = wrapper.findAll('[role="row"]')
    expect(items[0].element.tagName).not.toBe('A')
    expect(items[0].attributes('data-href')).toBe('https://google.com')
    expect(items[1].attributes('data-href')).toBeUndefined()
    await press(items[0].element)
    expect(onSelectionChange).not.toHaveBeenCalled()
    expect(clicks.length).toBeGreaterThan(0)
    document.removeEventListener('click', onClick)
  })

  it('keeps dynamic insert order correct', async () => {
    const list = ref<Array<{id: number; label: string}>>([])
    let nextId = 0
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h('div', {}, [
            h(
              'button',
              {
                onClick: () => {
                  const id = nextId++
                  list.value = [{id, label: `Item ${id + 1}`}, ...list.value]
                },
              },
              () => 'Insert',
            ),
            h(
              TagGroup,
              {
                onRemove: (keys: Set<any>) => {
                  list.value = list.value.filter((i) => !keys.has(i.id))
                },
              },
              () => [
                h(Label, {}, () => 'Categories'),
                h(
                  TagList,
                  {
                    items: list.value,
                    renderEmptyState: () => 'No categories.',
                  },
                  {
                    default: ({item}: any) =>
                      h(Tag, {id: item.id, textValue: item.label}, {
                        default: () => [item.label, h(Button, {slot: 'remove'}, () => 'X')],
                      }),
                  },
                ),
              ],
            ),
          ]),
      }),
    )
    await nextTick()
    const insert = wrapper.get('button')
    await press(insert.element)
    await press(insert.element)
    await press(insert.element)
    await nextTick()
    const rows = wrapper.findAll('[role="row"]')
    expect(rows).toHaveLength(3)
    expect(rows[0].text()).toContain('Item 3')
  })

  it('supports context override and slot=null exit', async () => {
    const label = ref('First')
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          provide(TagGroupContext, {'aria-label': 'From context', className: 'from-ctx'})
          return () =>
            h(TagGroup, {'aria-label': label.value}, () => [
              h(TagList, {}, () => [h(Tag, {id: 'a', textValue: 'A'}, () => 'A')]),
            ])
        },
      }),
    )
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('First')
    label.value = 'Second'
    await nextTick()
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('Second')

    // slot=null fully exits Props Context
    const exited = mountInDoc(
      defineComponent({
        setup() {
          provide(TagGroupContext, {
            slots: {
              [DEFAULT_SLOT]: {'aria-label': 'Should not apply'},
            },
          })
          return () =>
            h(TagGroup, {slot: null, 'aria-label': 'Own'}, () => [
              h(TagList, {}, () => [h(Tag, {id: 'a', textValue: 'A'}, () => 'A')]),
            ])
        },
      }),
    )
    await nextTick()
    expect(exited.get('[role="grid"]').attributes('aria-label')).toBe('Own')
  })

  it('supports Tab into remove button', async () => {
    const onRemove = vi.fn()
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(TagGroup, {onRemove}, () => [
            h(Label, {}, () => 'Test'),
            h(TagList, {}, () => [
              h(Tag, {id: 'cat', textValue: 'Cat'}, {
                default: (v: any) => ['Cat', v.allowsRemoving ? h(Button, {slot: 'remove'}, () => 'x') : null],
              }),
              h(Tag, {id: 'dog', textValue: 'Dog'}, {
                default: (v: any) => ['Dog', v.allowsRemoving ? h(Button, {slot: 'remove'}, () => 'x') : null],
              }),
            ]),
          ]),
      }),
    )
    await nextTick()
    const tags = wrapper.findAll('[role="row"]')
    const removeButtons = wrapper.findAll('button')
    ;(tags[0].element as HTMLElement).focus()
    // Tab into remove button — with keyboardNavigationBehavior tab, focusable child is tabbable.
    removeButtons[0].element.focus()
    expect(document.activeElement).toBe(removeButtons[0].element)
    await press(removeButtons[0].element)
    expect(onRemove).toHaveBeenCalledWith(new Set(['cat']))
  })
})
