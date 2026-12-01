import {defineComponent, h, nextTick, provide} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {dispatchPointer} from '../../../../test/dom-events'
import {
  Breadcrumb,
  Breadcrumbs,
  BreadcrumbsContext,
  Link,
} from 'vue-aria-components'
import {Collection} from 'vue-aria-components/Collection'
import * as BreadcrumbsEntry from 'vue-aria-components/Breadcrumbs'

function mountInDoc(component: any, options: any = {}) {
  return mount(component, {attachTo: document.body, ...options})
}

async function press(el: Element) {
  dispatchPointer(el, 'pointerdown')
  dispatchPointer(el, 'pointerup')
  el.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, button: 0}))
  await nextTick()
}

function renderBreadcrumbs(breadcrumbsProps: any = {}, itemProps: any = {}) {
  return mountInDoc(
    defineComponent({
      setup: () => () =>
        h(Breadcrumbs, breadcrumbsProps, () => [
          h(Breadcrumb, itemProps, () => h(Link, {href: '/'}, () => 'Home')),
          h(Breadcrumb, itemProps, () => h(Link, {href: '/react-aria'}, () => 'React Aria')),
          h(Breadcrumb, itemProps, () => h(Link, {}, () => 'useBreadcrumbs')),
        ]),
    }),
  )
}

describe('Breadcrumbs', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('exports Symbol.for context identity across root and subpath', async () => {
    const root = await import('vue-aria-components')
    const sub = await import('vue-aria-components/Breadcrumbs')
    expect(root.BreadcrumbsContext).toBe(Symbol.for('vue-aria-components.BreadcrumbsContext'))
    expect(sub.BreadcrumbsContext).toBe(root.BreadcrumbsContext)
    expect(sub.Breadcrumbs).toBe(root.Breadcrumbs)
    expect(sub.Breadcrumb).toBe(root.Breadcrumb)
    expect(sub.Link).toBe(root.Link)
    expect(sub).not.toHaveProperty('Collection')
    expect(sub).not.toHaveProperty('Button')
    expect(sub).not.toHaveProperty('Label')
    expect(sub).not.toHaveProperty('Text')
    expect(sub).not.toHaveProperty('DEFAULT_SLOT')
    expect(BreadcrumbsEntry).not.toHaveProperty('Collection')
  })

  it('renders with default class, last item current, default aria-label', async () => {
    const wrapper = renderBreadcrumbs()
    await nextTick()
    const list = wrapper.get('ol').element
    expect(list.className).toContain('react-aria-Breadcrumbs')
    expect(list.getAttribute('aria-label')).toBe('Breadcrumbs')

    const items = wrapper.findAll('li')
    expect(items).toHaveLength(3)
    for (const item of items) {
      expect(item.classes()).toContain('react-aria-Breadcrumb')
    }
    expect(items[2].attributes('data-current')).toBe('true')
    expect(items[0].attributes('data-current')).toBeUndefined()

    const links = wrapper.findAll('[role="link"], a')
    expect(links[0].classes()).toContain('react-aria-Link')
    expect(links[0].attributes('aria-current')).toBeUndefined()
    expect(links[2].attributes('aria-current')).toBe('page')
  })

  it('supports custom class and DOM / aria props', async () => {
    const wrapper = renderBreadcrumbs(
      {className: 'breadcrumbs', 'data-foo': 'bar', 'aria-label': 'test group'},
      {className: 'item', 'data-bar': 'foo', 'aria-label': 'test item'},
    )
    await nextTick()
    const list = wrapper.get('ol').element
    expect(list.className).toContain('breadcrumbs')
    expect(list.getAttribute('data-foo')).toBe('bar')
    expect(list.getAttribute('aria-label')).toBe('test group')
    for (const item of wrapper.findAll('li')) {
      expect(item.classes()).toContain('item')
      expect(item.attributes('data-bar')).toBe('foo')
      expect(item.attributes('aria-label')).toBe('test item')
    }
  })

  it('supports slot via BreadcrumbsContext', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          provide(BreadcrumbsContext, {slots: {test: {'aria-label': 'test'}}})
          return () =>
            h(Breadcrumbs, {slot: 'test'}, () => [
              h(Breadcrumb, {}, () => h(Link, {}, () => 'Test')),
            ])
        },
      }),
    )
    await nextTick()
    const list = wrapper.get('ol').element
    expect(list.getAttribute('slot')).toBe('test')
    expect(list.getAttribute('aria-label')).toBe('test')
  })

  it('supports dynamic Collection items and render props', async () => {
    const items = [
      {id: 1, name: 'Item 1'},
      {id: 2, name: 'Item 2'},
      {id: 3, name: 'Item 3'},
    ]
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Breadcrumbs, {items}, {
            default: (slot: any) =>
              h(Breadcrumb, {id: slot.item.id}, {
                default: ({isCurrent}: any) => (isCurrent ? 'Current' : slot.item.name),
              }),
          }),
      }),
    )
    await nextTick()
    expect(wrapper.findAll('li').map((it) => it.text())).toEqual(['Item 1', 'Item 2', 'Current'])
  })

  it('supports nested Collection component', async () => {
    const items = [
      {id: 'a', name: 'A'},
      {id: 'b', name: 'B'},
    ]
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Breadcrumbs, {}, () =>
            h(Collection, {items}, {
              default: ({item}: any) => h(Breadcrumb, {id: item.id}, () => item.name),
            }),
          ),
      }),
    )
    await nextTick()
    const lis = wrapper.findAll('li')
    expect(lis.map((it) => it.text())).toEqual(['A', 'B'])
    expect(lis[1].attributes('data-current')).toBe('true')
  })

  it('fires onAction for non-current items only; group disabled blocks navigation', async () => {
    const onAction = vi.fn()
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Breadcrumbs, {onAction}, () => [
            h(Breadcrumb, {id: 'home'}, () => h(Link, {href: '/'}, () => 'Home')),
            h(Breadcrumb, {id: 'here'}, () => h(Link, {}, () => 'Here')),
          ]),
      }),
    )
    await nextTick()
    const links = wrapper.findAll('[role="link"], a')
    await press(links[0].element)
    expect(onAction).toHaveBeenCalledWith('home')
    onAction.mockClear()
    await press(links[1].element)
    expect(onAction).not.toHaveBeenCalled()

    const disabled = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(Breadcrumbs, {isDisabled: true, onAction}, () => [
            h(Breadcrumb, {id: 'home'}, () => h(Link, {href: '/'}, () => 'Home')),
            h(Breadcrumb, {id: 'here'}, () => h(Link, {}, () => 'Here')),
          ]),
      }),
    )
    await nextTick()
    const dLinks = disabled.findAll('[role="link"], a')
    expect(dLinks[0].attributes('data-disabled')).toBe('true')
    await press(dLinks[0].element)
    expect(onAction).not.toHaveBeenCalled()
  })

  it('marks current Link as not navigable (span / disabled)', async () => {
    const wrapper = renderBreadcrumbs()
    await nextTick()
    const links = wrapper.findAll('[role="link"], a')
    const current = links[2].element
    expect(current.getAttribute('aria-current')).toBe('page')
    expect(current.getAttribute('data-disabled')).toBe('true')
    // No href on current in this fixture; disabled via context → span role=link
    expect(current.tagName).toBe('SPAN')
  })
})
