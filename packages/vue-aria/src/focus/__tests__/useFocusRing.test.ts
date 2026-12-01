import {defineComponent, h, isRef, nextTick} from 'vue'
import {flushPromises, mount} from '@vue/test-utils'
import {afterEach, describe, expect, it} from 'vitest'
import {dispatchKey, dispatchPointer} from '../../../../../test/dom-events'
import {useFocusRing} from 'vue-aria/useFocusRing'
import {FocusRing} from 'vue-aria/FocusRing'
import {setInteractionModality} from '../../interactions/focusVisible'

function mountInDoc(...args: Parameters<typeof mount>) {
  const [component, options] = args
  return mount(component, {...options, attachTo: document.body})
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('useFocusRing', () => {
  it('returns focusProps as a live plain object (not ComputedRef / snapshot)', () => {
    let focusProps: ReturnType<typeof useFocusRing>['focusProps'] | undefined
    const Probe = defineComponent({
      setup() {
        const result = useFocusRing()
        focusProps = result.focusProps
        return () => h('button', focusProps, 'probe')
      },
    })
    mountInDoc(Probe)
    expect(focusProps).toBeDefined()
    expect(isRef(focusProps)).toBe(false)
    expect(typeof focusProps).toBe('object')
    expect(typeof focusProps!.onFocus).toBe('function')
    expect(typeof focusProps!.onBlur).toBe('function')
  })

  it('uses onFocusin/onFocusout when within is true', () => {
    let focusProps: ReturnType<typeof useFocusRing>['focusProps'] | undefined
    const Probe = defineComponent({
      setup() {
        const result = useFocusRing({within: true})
        focusProps = result.focusProps
        return () => h('div', focusProps, [h('button', 'inner')])
      },
    })
    mountInDoc(Probe)
    expect(typeof focusProps!.onFocusin).toBe('function')
    expect(typeof focusProps!.onFocusout).toBe('function')
    expect(focusProps!.onFocus).toBeUndefined()
    expect(focusProps!.onBlur).toBeUndefined()
  })

  it('sets isFocused / isFocusVisible on keyboard focus (within false)', async () => {
    setInteractionModality('keyboard')
    const Probe = defineComponent({
      setup() {
        const {isFocused, isFocusVisible, focusProps} = useFocusRing()
        return () =>
          h(
            'button',
            {
              type: 'button',
              ...focusProps,
              'data-focused': isFocused.value || undefined,
              'data-focus-visible': isFocusVisible.value || undefined,
            },
            `${isFocused.value}:${isFocusVisible.value}`,
          )
      },
    })
    const wrapper = mountInDoc(Probe)
    const el = wrapper.element as HTMLElement
    dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
    el.focus()
    await nextTick()
    expect(wrapper.text()).toBe('true:true')

    dispatchPointer(el, 'pointerdown')
    await nextTick()
    expect(wrapper.text()).toBe('true:false')
  })

  it('tracks descendant focus when within is true', async () => {
    setInteractionModality('keyboard')
    const Probe = defineComponent({
      setup() {
        const {isFocused, isFocusVisible, focusProps} = useFocusRing({within: true})
        return () =>
          h('div', focusProps, [
            h(
              'button',
              {
                type: 'button',
                'data-testid': 'inner',
              },
              `${isFocused.value}:${isFocusVisible.value}`,
            ),
          ])
      },
    })
    const wrapper = mountInDoc(Probe)
    const inner = wrapper.get('[data-testid="inner"]').element as HTMLElement
    dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
    inner.focus()
    inner.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
    await nextTick()
    expect(wrapper.text()).toBe('true:true')
  })

  it('respects isTextInput for non-Tab/Escape keyboard modality', async () => {
    const Probe = defineComponent({
      setup() {
        const {isFocused, isFocusVisible, focusProps} = useFocusRing({isTextInput: true})
        return () =>
          h(
            'input',
            {
              ...focusProps,
              'data-focus-visible': isFocusVisible.value || undefined,
            },
            `${isFocused.value}:${isFocusVisible.value}`,
          )
      },
    })
    const wrapper = mountInDoc(Probe)
    const el = wrapper.element as HTMLElement
    // Pointer first so modality is pointer, then focus.
    dispatchPointer(document.body, 'pointerdown')
    el.focus()
    await nextTick()
    expect(wrapper.text()).toBe('true:false')

    // Non-Tab key while text input: listener should ignore (stay not visible).
    dispatchKey(document, 'keydown', {key: 'a'})
    await nextTick()
    expect(wrapper.text()).toBe('true:false')

    // Tab should make focus visible.
    dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
    await nextTick()
    expect(wrapper.text()).toBe('true:true')
  })

  it('seeds modality visibility from autoFocus without focusing', async () => {
    setInteractionModality('pointer')
    let ring: ReturnType<typeof useFocusRing> | undefined
    const Probe = defineComponent({
      setup() {
        ring = useFocusRing({autoFocus: true})
        return () => h('button', ring!.focusProps, `${ring!.isFocused.value}:${ring!.isFocusVisible.value}`)
      },
    })
    mountInDoc(Probe)
    // Official: public isFocusVisible starts false (not focused yet); state.isFocusVisible is seeded.
    expect(ring!.isFocused.value).toBe(false)
    expect(ring!.isFocusVisible.value).toBe(false)

    setInteractionModality('keyboard')
    const el = document.querySelector('button') as HTMLElement
    el.focus()
    await nextTick()
    // After focus under keyboard modality, ring is visible.
    expect(ring!.isFocused.value).toBe(true)
    expect(ring!.isFocusVisible.value).toBe(true)
  })
})

describe('FocusRing', () => {
  it('merges focusClass when focused and focusRingClass when focus-visible', async () => {
    setInteractionModality('keyboard')
    const wrapper = mountInDoc({
      components: {FocusRing},
      template: `
        <FocusRing focus-class="is-focused" focus-ring-class="is-focus-visible">
          <button type="button">child</button>
        </FocusRing>
      `,
    })
    const el = wrapper.get('button').element as HTMLElement
    expect(el.className).not.toContain('is-focused')
    expect(el.className).not.toContain('is-focus-visible')

    dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
    el.focus()
    await nextTick()
    expect(el.className).toContain('is-focused')
    expect(el.className).toContain('is-focus-visible')

    dispatchPointer(el, 'pointerdown')
    await nextTick()
    expect(el.className).toContain('is-focused')
    expect(el.className).not.toContain('is-focus-visible')
  })

  it('passes within through to descendant focus tracking', async () => {
    setInteractionModality('keyboard')
    const wrapper = mountInDoc({
      components: {FocusRing},
      template: `
        <FocusRing within focus-class="is-focused" focus-ring-class="ring">
          <div data-testid="wrap"><button type="button" data-testid="inner">x</button></div>
        </FocusRing>
      `,
    })
    const wrap = wrapper.get('[data-testid="wrap"]').element as HTMLElement
    const inner = wrapper.get('[data-testid="inner"]').element as HTMLElement
    dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
    inner.focus()
    wrap.dispatchEvent(
      new FocusEvent('focusin', {bubbles: true, relatedTarget: null}),
    )
    // Ensure focusin reaches the wrapped div handlers via the real DOM path.
    await flushPromises()
    await nextTick()
    // If within wiring works, focused class appears on the slotted root.
    expect(wrap.className.includes('is-focused') || wrap.className.includes('ring')).toBe(true)
  })
})
