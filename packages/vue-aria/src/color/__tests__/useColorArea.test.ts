import {defineComponent, h, isRef, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {useColorArea} from '../useColorArea'
import {useColorAreaState} from 'vue-stately/useColorAreaState'

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

function rect(width = 100, height = 100) {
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

function mountArea(props: Record<string, any> = {}) {
  let state: any
  let aria: any
  const containerRef = ref<HTMLElement | null>(null)
  const inputXRef = ref<HTMLInputElement | null>(null)
  const inputYRef = ref<HTMLInputElement | null>(null)
  const wrapper = mount(
    defineComponent({
      setup() {
        state = useColorAreaState({
          defaultValue: 'hsl(0, 100%, 50%)',
          ...props,
        })
        aria = useColorArea(
          {
            containerRef,
            inputXRef,
            inputYRef,
            'aria-label': 'Color',
            ...props,
          },
          state,
        )
        return () =>
          h('div', {ref: containerRef, 'data-testid': 'area', ...aria.colorAreaProps}, [
            h('div', {'data-testid': 'thumb', ...aria.thumbProps}, [
              h('input', {ref: inputXRef, 'data-testid': 'x', ...aria.xInputProps}),
              h('input', {ref: inputYRef, 'data-testid': 'y', ...aria.yInputProps}),
            ]),
          ])
      },
    }),
    {attachTo: document.body},
  )
  return {state, aria: aria!, wrapper}
}

describe('useColorArea', () => {
  it('returns plain live props with gradient styles and 2d slider semantics', () => {
    const {aria, wrapper} = mountArea()
    expect(isRef(aria.colorAreaProps)).toBe(false)
    expect(isRef(aria.thumbProps)).toBe(false)
    expect(isRef(aria.xInputProps)).toBe(false)
    expect(isRef(aria.yInputProps)).toBe(false)
    expect(aria.colorAreaProps.role).toBe('group')
    expect(aria.thumbProps.role).toBe('presentation')
    expect(aria.xInputProps.type).toBe('range')
    expect(aria.yInputProps.type).toBe('range')
    expect(aria.xInputProps['aria-orientation']).toBe('horizontal')
    expect(aria.yInputProps['aria-orientation']).toBe('vertical')
    expect(aria.xInputProps['aria-roledescription']).toMatch(/2D slider/i)
    expect(aria.colorAreaProps.style.background).toBeTruthy()
    expect(aria.thumbProps.style.position).toBe('absolute')
    wrapper.unmount()
  })

  it('moves via keyboard ArrowRight on the thumb (useMove)', async () => {
    const stub = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(() => rect() as DOMRect)
    const {state, wrapper} = mountArea({defaultValue: 'hsl(0, 50%, 50%)'})
    await tick()
    const thumb = document.querySelector('[data-testid="thumb"]') as HTMLElement
    const beforeX = state.xValue
    thumb.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}),
    )
    await tick()
    expect(state.xValue).toBeGreaterThan(beforeX)
    wrapper.unmount()
    stub.mockRestore()
  })

  it('PageUp increments Y via keyboard shortcut', async () => {
    const {state, wrapper} = mountArea({defaultValue: 'hsl(0, 50%, 40%)'})
    await tick()
    const thumb = document.querySelector('[data-testid="thumb"]') as HTMLElement
    const beforeY = state.yValue
    thumb.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'PageUp', bubbles: true, cancelable: true}),
    )
    await tick()
    expect(state.yValue).toBeGreaterThan(beforeY)
    wrapper.unmount()
  })
})
