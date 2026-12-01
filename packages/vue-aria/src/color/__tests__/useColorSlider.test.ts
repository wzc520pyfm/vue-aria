import {defineComponent, h, isRef, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {useColorSlider} from '../useColorSlider'
import {useColorSliderState} from 'vue-stately/useColorSliderState'

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

function rect(width = 100, height = 20) {
  return {
    top: 0,
    left: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON() {
      return {}
    },
  }
}

function mountSlider(props: Record<string, any> = {}) {
  let state: any
  let aria: any
  const trackRef = ref<HTMLElement | null>(null)
  const inputRef = ref<HTMLInputElement | null>(null)
  const wrapper = mount(
    defineComponent({
      setup() {
        state = useColorSliderState({
          locale: 'en-US',
          channel: props.channel ?? 'hue',
          defaultValue: props.defaultValue ?? 'hsl(0, 100%, 50%)',
          ...props,
        })
        aria = useColorSlider(
          {
            channel: props.channel ?? 'hue',
            trackRef,
            inputRef,
            ...props,
          },
          state,
        )
        return () =>
          h('div', [
            h('div', {ref: trackRef, 'data-testid': 'track', ...aria.trackProps}),
            h('div', {'data-testid': 'thumb', ...aria.thumbProps}, [
              h('input', {ref: inputRef, 'data-testid': 'input', ...aria.inputProps}),
            ]),
          ])
      },
    }),
    {attachTo: document.body},
  )
  return {state, aria: aria!, trackRef, inputRef, wrapper}
}

describe('useColorSlider', () => {
  it('returns plain live props with a hue gradient background', () => {
    const {aria, wrapper} = mountSlider({'aria-label': 'Hue'})
    expect(isRef(aria.trackProps)).toBe(false)
    expect(isRef(aria.inputProps)).toBe(false)
    expect(isRef(aria.thumbProps)).toBe(false)
    expect(aria.trackProps.style.background).toMatch(/linear-gradient/)
    expect(aria.trackProps.style.forcedColorAdjust).toBe('none')
    expect(aria.inputProps.type).toBe('range')
    expect(aria.inputProps['aria-valuetext']).toMatch(/red/i)
    wrapper.unmount()
  })

  it('moves via keyboard ArrowRight on the range input', async () => {
    const stub = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(() => rect() as DOMRect)
    const {state, wrapper} = mountSlider({
      channel: 'hue',
      defaultValue: 'hsl(10, 100%, 50%)',
      'aria-label': 'Hue',
    })
    await tick()
    const input = document.querySelector('[data-testid="input"]') as HTMLInputElement
    const before = state.value.getChannelValue('hue')
    input.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}),
    )
    await tick()
    expect(state.value.getChannelValue('hue')).toBeGreaterThan(before)
    wrapper.unmount()
    stub.mockRestore()
  })

  it('appends color name for non-hue non-alpha channels', () => {
    const {aria, wrapper} = mountSlider({
      channel: 'red',
      defaultValue: '#808080',
      'aria-label': 'Red',
    })
    expect(aria.inputProps['aria-valuetext']).toMatch(/,/)
    expect(aria.trackProps.style.background).toMatch(/linear-gradient/)
    wrapper.unmount()
  })

  it('supports pointer drag basics on the track', async () => {
    const stub = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(() => rect() as DOMRect)
    const {state, wrapper} = mountSlider({
      channel: 'hue',
      defaultValue: 'hsl(0, 100%, 50%)',
      'aria-label': 'Hue',
    })
    await tick()
    const track = document.querySelector('[data-testid="track"]') as HTMLElement
    const before = state.value.getChannelValue('hue')
    track.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        clientX: 50,
        clientY: 10,
      }),
    )
    window.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        clientX: 50,
        clientY: 10,
      }),
    )
    await tick()
    expect(state.value.getChannelValue('hue')).not.toBe(before)
    wrapper.unmount()
    stub.mockRestore()
  })
})
