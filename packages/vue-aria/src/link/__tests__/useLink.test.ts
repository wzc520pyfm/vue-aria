import {defineComponent, h, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {useLink} from '../useLink'
import {dispatchPointer} from '../../../../../test/dom-events'

describe('useLink', () => {
  it('handles defaults (anchor elementType)', () => {
    let linkProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({linkProps} = useLink({}, r))
          return () => h('a', {ref: r, ...linkProps}, 'Test Link')
        },
      }),
    )
    expect(linkProps.role).toBeUndefined()
    expect(linkProps.tabIndex).toBe(0)
    expect(typeof linkProps.onKeydown === 'function' || typeof linkProps.onKeyDown === 'function').toBe(
      true,
    )
  })

  it('handles custom element type with role=link', () => {
    let linkProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({linkProps} = useLink({elementType: 'div'}, r))
          return () => h('div', {ref: r, ...linkProps}, 'Test Link')
        },
      }),
    )
    expect(linkProps.role).toBe('link')
    expect(linkProps.tabIndex).toBe(0)
  })

  it('handles isDisabled on non-anchor', () => {
    let linkProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({linkProps} = useLink({elementType: 'span', isDisabled: true}, r))
          return () => h('span', {ref: r, ...linkProps}, 'Test Link')
        },
      }),
    )
    expect(linkProps.role).toBe('link')
    expect(linkProps['aria-disabled']).toBe(true)
    expect(linkProps.tabIndex).toBeUndefined()
  })

  it('exposes href and aria-current via live getters', () => {
    const href = ref('/home')
    const current = ref<'page' | undefined>('page')
    let linkProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({linkProps} = useLink(
            {
              href: () => href.value,
              'aria-current': () => current.value,
            },
            r,
          ))
          return () => h('a', {ref: r, ...linkProps}, 'Home')
        },
      }),
    )
    expect(linkProps.href).toBe('/home')
    expect(linkProps['aria-current']).toBe('page')
    href.value = '/about'
    current.value = undefined
    expect(linkProps.href).toBe('/about')
    expect(linkProps['aria-current']).toBeUndefined()
  })

  it('fires onPress when pressed', async () => {
    const onPress = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          const {linkProps} = useLink({elementType: 'span', onPress}, r)
          return () => h('span', {ref: r, ...linkProps}, 'Go')
        },
      }),
      {attachTo: document.body},
    )
    const el = wrapper.element
    dispatchPointer(el, 'pointerdown')
    dispatchPointer(el, 'pointerup')
    dispatchPointer(el, 'click')
    expect(onPress).toHaveBeenCalled()
  })
})
