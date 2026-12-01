import {defineComponent, h, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {useBreadcrumbs} from '../useBreadcrumbs'
import {useBreadcrumbItem} from '../useBreadcrumbItem'

describe('useBreadcrumbs', () => {
  it('handles default localized aria-label', () => {
    let navProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          ;({navProps} = useBreadcrumbs({}))
          return () => h('ol', navProps)
        },
      }),
    )
    expect(navProps['aria-label']).toBe('Breadcrumbs')
  })

  it('handles custom aria-label', () => {
    let navProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          ;({navProps} = useBreadcrumbs({'aria-label': 'test-label'}))
          return () => h('ol', navProps)
        },
      }),
    )
    expect(navProps['aria-label']).toBe('test-label')
  })

  it('keeps custom aria-label live', () => {
    const label = ref<string | undefined>(undefined)
    let navProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          ;({navProps} = useBreadcrumbs({'aria-label': () => label.value}))
          return () => h('ol', navProps)
        },
      }),
    )
    expect(navProps['aria-label']).toBe('Breadcrumbs')
    label.value = 'Trail'
    expect(navProps['aria-label']).toBe('Trail')
  })
})

describe('useBreadcrumbItem', () => {
  it('handles span elements', () => {
    let itemProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({itemProps} = useBreadcrumbItem({elementType: 'span'}, r))
          return () => h('span', {ref: r, ...itemProps}, 'Item')
        },
      }),
    )
    expect(itemProps.tabIndex).toBe(0)
    expect(itemProps.role).toBe('link')
    expect(itemProps['aria-disabled']).toBeUndefined()
  })

  it('restores aria-current on current item and clears tabIndex', () => {
    let itemProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({itemProps} = useBreadcrumbItem({elementType: 'span', isCurrent: true}, r))
          return () => h('span', {ref: r, ...itemProps}, 'Current')
        },
      }),
    )
    expect(itemProps.tabIndex).toBeUndefined()
    expect(itemProps.role).toBe('link')
    expect(itemProps['aria-current']).toBe('page')
  })

  it('handles isDisabled', () => {
    let itemProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({itemProps} = useBreadcrumbItem({elementType: 'span', isDisabled: true}, r))
          return () => h('span', {ref: r, ...itemProps}, 'Disabled')
        },
      }),
    )
    expect(itemProps.tabIndex).toBeUndefined()
    expect(itemProps.role).toBe('link')
    expect(itemProps['aria-disabled']).toBe(true)
  })

  it('handles default anchor without role', () => {
    let itemProps: Record<string, any> = {}
    mount(
      defineComponent({
        setup() {
          const r = ref<HTMLElement | null>(null)
          ;({itemProps} = useBreadcrumbItem({href: 'https://example.com'}, r))
          return () => h('a', {ref: r, ...itemProps}, 'Breadcrumb Item')
        },
      }),
    )
    expect(itemProps.tabIndex).toBe(0)
    expect(itemProps.role).toBeUndefined()
    expect(itemProps['aria-disabled']).toBeUndefined()
  })
})
