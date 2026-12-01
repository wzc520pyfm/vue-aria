import {defineComponent, h, isRef, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {useColorWheel} from '../useColorWheel'
import {useColorWheelState} from 'vue-stately/useColorWheelState'

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

function mountWheel(props: Record<string, any> = {}) {
  let state: any
  let aria: any
  const inputRef = ref<HTMLInputElement | null>(null)
  const wrapper = mount(
    defineComponent({
      setup() {
        state = useColorWheelState({
          defaultValue: 'hsl(0, 100%, 50%)',
          ...props,
        })
        aria = useColorWheel(
          {
            outerRadius: 100,
            innerRadius: 80,
            'aria-label': 'Hue',
            ...props,
          },
          state,
          inputRef,
        )
        return () =>
          h('div', {'data-testid': 'track', ...aria.trackProps}, [
            h('div', {'data-testid': 'thumb', ...aria.thumbProps}, [
              h('input', {ref: inputRef, 'data-testid': 'input', ...aria.inputProps}),
            ]),
          ])
      },
    }),
    {attachTo: document.body},
  )
  return {state, aria: aria!, wrapper}
}

describe('useColorWheel', () => {
  it('returns plain live props with conic gradient and hue labelling', () => {
    const {aria, wrapper} = mountWheel()
    expect(isRef(aria.trackProps)).toBe(false)
    expect(isRef(aria.thumbProps)).toBe(false)
    expect(isRef(aria.inputProps)).toBe(false)
    expect(aria.trackProps.style.background).toMatch(/conic-gradient/)
    expect(aria.trackProps.style.width).toBe(200)
    expect(aria.trackProps.style.height).toBe(200)
    expect(aria.inputProps.type).toBe('range')
    expect(aria.inputProps['aria-valuetext']).toMatch(/red/i)
    expect(aria.thumbProps.style.position).toBe('absolute')
    wrapper.unmount()
  })

  it('moves via keyboard ArrowRight on the thumb (useMove)', async () => {
    const {state, wrapper} = mountWheel()
    await tick()
    const thumb = document.querySelector('[data-testid="thumb"]') as HTMLElement
    const before = state.hue
    thumb.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}),
    )
    await tick()
    expect(state.hue).not.toBe(before)
    wrapper.unmount()
  })

  it('PageUp increments hue via keyboard shortcut', async () => {
    const {state, wrapper} = mountWheel()
    await tick()
    const thumb = document.querySelector('[data-testid="thumb"]') as HTMLElement
    const before = state.hue
    thumb.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'PageUp', bubbles: true, cancelable: true}),
    )
    await tick()
    expect(state.hue).not.toBe(before)
    wrapper.unmount()
  })

  it('defaults aria-label to hue channel name when unlabeled', () => {
    const {aria, wrapper} = mountWheel({'aria-label': undefined})
    expect(aria.inputProps['aria-label']).toMatch(/hue/i)
    wrapper.unmount()
  })
})
