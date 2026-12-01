/*
 * Behavior tests for vue-aria `useListFormatter`, aligned with the official
 * `react-aria@3.53.1` hook contract
 * (`packages/react-aria/src/i18n/useListFormatter.tsx` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc)
 * and existing Vue formatter conventions (live locale reads).
 * The official pin has no standalone list-formatter test file.
 */
import {defineComponent, h, nextTick, provide, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {I18nProvider, useListFormatter} from 'vue-aria'
import {useListFormatter as useListFormatterSub} from 'vue-aria/useListFormatter'
import {I18nContextKey} from '../I18nProvider'
import * as vueAriaRoot from 'vue-aria'
import * as vueStatelyRoot from 'vue-stately'
import * as vueAriaComponentsRoot from 'vue-aria-components'

function renderHook<T>(fn: () => T, locale?: string) {
  let current!: T
  const Probe = defineComponent({
    setup() {
      current = fn()
      return () => null
    },
  })
  const wrapper = mount(
    defineComponent({
      setup() {
        return () => (locale ? h(I18nProvider as any, {locale}, () => h(Probe)) : h(Probe))
      },
    }),
  )
  return {
    result: {
      get current() {
        return current
      },
    },
    unmount: () => wrapper.unmount(),
  }
}

describe('useListFormatter', () => {
  it('returns a usable Intl.ListFormat with format, formatToParts, and resolvedOptions', () => {
    const {result, unmount} = renderHook(
      () => useListFormatter({style: 'long', type: 'conjunction'}),
      'en-US',
    )
    expect(typeof result.current.format).toBe('function')
    expect(typeof result.current.formatToParts).toBe('function')
    expect(typeof result.current.resolvedOptions).toBe('function')
    expect(result.current.format(['A', 'B', 'C'])).toBe('A, B, and C')
    const parts = result.current.formatToParts(['A', 'B'])
    expect(parts.some((p) => p.type === 'element')).toBe(true)
    expect(result.current.resolvedOptions().locale).toMatch(/^en/)
    unmount()
  })

  it('honors list format options (conjunction vs disjunction)', () => {
    const and = renderHook(
      () => useListFormatter({style: 'long', type: 'conjunction'}),
      'en-US',
    )
    const or = renderHook(
      () => useListFormatter({style: 'long', type: 'disjunction'}),
      'en-US',
    )
    expect(and.result.current.format(['A', 'B'])).toBe('A and B')
    expect(or.result.current.format(['A', 'B'])).toBe('A or B')
    and.unmount()
    or.unmount()
  })

  it('follows I18nProvider locale for format and resolvedOptions', () => {
    const en = renderHook(
      () => useListFormatter({style: 'long', type: 'conjunction'}),
      'en-US',
    )
    const de = renderHook(
      () => useListFormatter({style: 'long', type: 'conjunction'}),
      'de-DE',
    )
    expect(en.result.current.resolvedOptions().locale).toMatch(/^en/)
    expect(de.result.current.resolvedOptions().locale).toMatch(/^de/)
    expect(en.result.current.format(['A', 'B', 'C'])).toBe('A, B, and C')
    expect(de.result.current.format(['A', 'B', 'C'])).toBe('A, B und C')
    en.unmount()
    de.unmount()
  })

  it('tracks live locale switches without remounting the hook consumer', async () => {
    const locale = ref('en-US')
    let formatter!: Intl.ListFormat
    const Child = defineComponent({
      setup() {
        formatter = useListFormatter({style: 'long', type: 'conjunction'})
        return () => h('span', formatter.format(['A', 'B', 'C']))
      },
    })
    const ReactiveProvider = defineComponent({
      setup(_, {slots}) {
        provide(I18nContextKey, {
          get locale() {
            return locale.value
          },
          get direction() {
            return 'ltr' as const
          },
        })
        return () => slots.default?.()
      },
    })
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => h(ReactiveProvider, null, () => h(Child))
        },
      }),
    )

    expect(formatter.resolvedOptions().locale).toMatch(/^en/)
    expect(formatter.format(['A', 'B', 'C'])).toBe('A, B, and C')

    locale.value = 'de-DE'
    await nextTick()
    expect(formatter.resolvedOptions().locale).toMatch(/^de/)
    expect(formatter.format(['A', 'B', 'C'])).toBe('A, B und C')
    wrapper.unmount()
  })

  it('falls back via useLocale when no I18nProvider is present', () => {
    const {result, unmount} = renderHook(() => useListFormatter())
    expect(typeof result.current.format).toBe('function')
    const resolved = result.current.resolvedOptions()
    expect(typeof resolved.locale).toBe('string')
    expect(resolved.locale.length).toBeGreaterThan(0)
    expect(result.current.format(['X', 'Y']).length).toBeGreaterThan(0)
    unmount()
  })

  it('accepts MaybeRefOrGetter options and re-reads them at format time', async () => {
    const type = ref<'conjunction' | 'disjunction'>('conjunction')
    let formatter!: Intl.ListFormat
    const {unmount} = renderHook(() => {
      formatter = useListFormatter(() => ({style: 'long', type: type.value}))
      return formatter
    }, 'en-US')

    expect(formatter.format(['A', 'B'])).toBe('A and B')
    type.value = 'disjunction'
    await nextTick()
    expect(formatter.format(['A', 'B'])).toBe('A or B')
    unmount()
  })

  it('exports useListFormatter from root and subpath only; not from vue-stately or vue-aria-components', () => {
    expect(typeof useListFormatter).toBe('function')
    expect(typeof useListFormatterSub).toBe('function')
    expect(vueAriaRoot).toHaveProperty('useListFormatter')
    expect(vueAriaRoot).not.toHaveProperty('ListFormatterOptions')
    expect(vueStatelyRoot).not.toHaveProperty('useListFormatter')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useListFormatter')
  })
})
