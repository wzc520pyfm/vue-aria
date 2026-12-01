/*
 * Behavior tests for vue-aria `useCollator`, aligned with the official
 * `react-aria@3.53.1` hook contract
 * (`packages/react-aria/src/i18n/useCollator.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc)
 * and existing Vue formatter conventions (live locale reads).
 * The official pin has no standalone collator test file.
 */
import {defineComponent, h, nextTick, provide, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {I18nProvider, useCollator} from 'vue-aria'
import {useCollator as useCollatorSub} from 'vue-aria/useCollator'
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

describe('useCollator', () => {
  it('returns a usable Intl.Collator with compare and resolvedOptions', () => {
    const {result, unmount} = renderHook(() => useCollator({sensitivity: 'base'}), 'en-US')
    expect(typeof result.current.compare).toBe('function')
    expect(typeof result.current.resolvedOptions).toBe('function')
    expect(result.current.compare('a', 'A')).toBe(0)
    expect(result.current.resolvedOptions().locale).toMatch(/^en/)
    unmount()
  })

  it('honors collator options (case-sensitive vs base)', () => {
    const base = renderHook(() => useCollator({sensitivity: 'base'}), 'en-US')
    const caseSensitive = renderHook(() => useCollator({sensitivity: 'case'}), 'en-US')
    expect(base.result.current.compare('a', 'A')).toBe(0)
    expect(caseSensitive.result.current.compare('a', 'A')).not.toBe(0)
    base.unmount()
    caseSensitive.unmount()
  })

  it('follows I18nProvider locale for resolvedOptions and compare', () => {
    const en = renderHook(() => useCollator({sensitivity: 'base'}), 'en-US')
    const sv = renderHook(() => useCollator({sensitivity: 'base'}), 'sv-SE')
    expect(en.result.current.resolvedOptions().locale).toMatch(/^en/)
    expect(sv.result.current.resolvedOptions().locale).toMatch(/^sv/)
    expect(en.result.current.compare('ä', 'z')).toBeLessThan(0)
    expect(sv.result.current.compare('ä', 'z')).toBeGreaterThan(0)
    en.unmount()
    sv.unmount()
  })

  it('tracks live locale switches without remounting the hook consumer', async () => {
    const locale = ref('en-US')
    let collator!: Intl.Collator
    const Child = defineComponent({
      setup() {
        collator = useCollator({sensitivity: 'base'})
        return () => h('span', collator.resolvedOptions().locale)
      },
    })
    // Mutable locale box (same live-getter style as I18nProvider) so Child setup is kept.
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

    expect(collator.resolvedOptions().locale).toMatch(/^en/)
    expect(collator.compare('ä', 'z')).toBeLessThan(0)

    locale.value = 'sv-SE'
    await nextTick()
    expect(collator.resolvedOptions().locale).toMatch(/^sv/)
    expect(collator.compare('ä', 'z')).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('falls back via useLocale when no I18nProvider is present', () => {
    const {result, unmount} = renderHook(() => useCollator())
    expect(typeof result.current.compare).toBe('function')
    const resolved = result.current.resolvedOptions()
    expect(typeof resolved.locale).toBe('string')
    expect(resolved.locale.length).toBeGreaterThan(0)
    unmount()
  })

  it('accepts MaybeRefOrGetter options and re-reads them at compare time', async () => {
    const sensitivity = ref<'base' | 'case'>('base')
    let collator!: Intl.Collator
    const {unmount} = renderHook(() => {
      collator = useCollator(() => ({sensitivity: sensitivity.value}))
      return collator
    }, 'en-US')

    expect(collator.compare('a', 'A')).toBe(0)
    sensitivity.value = 'case'
    await nextTick()
    expect(collator.compare('a', 'A')).not.toBe(0)
    unmount()
  })

  it('exports useCollator from root and subpath only; not from vue-stately or vue-aria-components', () => {
    expect(typeof useCollator).toBe('function')
    expect(typeof useCollatorSub).toBe('function')
    expect(vueAriaRoot).toHaveProperty('useCollator')
    expect(vueAriaRoot).not.toHaveProperty('CollatorOptions')
    expect(vueStatelyRoot).not.toHaveProperty('useCollator')
    expect(vueAriaComponentsRoot).not.toHaveProperty('useCollator')
  })
})
