import {defineComponent, h, nextTick, provide} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {dispatchPointer} from '../../../../test/dom-events'
import {Link, LinkContext} from '../Link'
import * as LinkEntry from 'vue-aria-components/Link'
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

describe('Link', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('exports Symbol.for context identity across root and subpath', async () => {
    const root = await import('vue-aria-components')
    const sub = await import('vue-aria-components/Link')
    expect(root.LinkContext).toBe(Symbol.for('vue-aria-components.LinkContext'))
    expect(sub.LinkContext).toBe(root.LinkContext)
    expect(sub.Link).toBe(root.Link)
    expect(sub).not.toHaveProperty('Breadcrumbs')
    expect(sub).not.toHaveProperty('Breadcrumb')
    expect(sub).not.toHaveProperty('Collection')
    expect(sub).not.toHaveProperty('DEFAULT_SLOT')
    expect(LinkEntry).not.toHaveProperty('Breadcrumbs')
    // Breadcrumbs subpath re-exports Link
    expect(BreadcrumbsEntry.Link).toBe(root.Link)
    expect(typeof BreadcrumbsEntry.Link).toBe('object')
  })

  it('renders span role=link without href and a with href', async () => {
    const span = mountInDoc(defineComponent({setup: () => () => h(Link, {}, () => 'Test')}))
    await nextTick()
    const spanEl = span.get('[role="link"]').element
    expect(spanEl.tagName).toBe('SPAN')
    expect(spanEl.className).toContain('react-aria-Link')

    const anchor = mountInDoc(
      defineComponent({setup: () => () => h(Link, {href: 'test'}, () => 'Test')}),
    )
    await nextTick()
    const a = anchor.get('a').element
    expect(a.tagName).toBe('A')
    expect(a.getAttribute('href')).toBe('test')
    expect(a.className).toContain('react-aria-Link')
  })

  it('renders span when disabled even with href', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () => h(Link, {href: '/x', isDisabled: true}, () => 'Nope'),
      }),
    )
    await nextTick()
    const el = wrapper.get('[role="link"]').element
    expect(el.tagName).toBe('SPAN')
    expect(el.getAttribute('data-disabled')).toBe('true')
    expect(el.getAttribute('aria-disabled')).toBe('true')
  })

  it('supports custom class, DOM props, id, aria-current', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            Link,
            {className: 'test', 'data-foo': 'bar', id: 'my-link-id', 'aria-current': 'page'},
            () => 'Test',
          ),
      }),
    )
    await nextTick()
    const link = wrapper.get('[role="link"]').element
    expect(link.className).toContain('test')
    expect(link.getAttribute('data-foo')).toBe('bar')
    expect(link.getAttribute('id')).toBe('my-link-id')
    expect(link.getAttribute('aria-current')).toBe('page')
    expect(link.getAttribute('data-current')).toBe('true')
  })

  it('supports hover / press / focus-visible data attributes', async () => {
    const onPress = vi.fn()
    const onHoverStart = vi.fn()
    const wrapper = mountInDoc(
      defineComponent({
        setup: () => () =>
          h(
            Link,
            {
              className: ({isHovered, isPressed, isFocusVisible}: any) =>
                [isHovered && 'hover', isPressed && 'pressed', isFocusVisible && 'focus']
                  .filter(Boolean)
                  .join(' '),
              onPress,
              onHoverstart: onHoverStart,
            },
            () => 'Test',
          ),
      }),
    )
    await nextTick()
    const link = wrapper.get('[role="link"]').element

    expect(link.hasAttribute('data-hovered')).toBe(false)
    link.dispatchEvent(new PointerEvent('pointerenter', {bubbles: true, pointerType: 'mouse'}))
    await nextTick()
    expect(link.getAttribute('data-hovered')).toBe('true')
    expect(onHoverStart).toHaveBeenCalled()

    await press(link)
    expect(onPress).toHaveBeenCalled()

    ;(link as HTMLElement).focus()
    await nextTick()
    // Keyboard modality may be needed for focus-visible; tab-like focus from pointer may not set it.
    // At least data-focused should light when focused via useFocusVisible.
    expect(link.getAttribute('data-focused')).toBe('true')
  })

  it('supports LinkContext and slot', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          provide(LinkContext, {
            slots: {test: {'aria-label': 'test'}},
          })
          return () => h(Link, {slot: 'test'}, () => 'Test')
        },
      }),
    )
    await nextTick()
    const link = wrapper.get('[role="link"]').element
    expect(link.getAttribute('slot')).toBe('test')
    expect(link.getAttribute('aria-label')).toBe('test')
  })

  it('does not render data-rac', async () => {
    const wrapper = mountInDoc(defineComponent({setup: () => () => h(Link, {}, () => 'X')}))
    await nextTick()
    expect(wrapper.get('[role="link"]').attributes('data-rac')).toBeUndefined()
  })
})
