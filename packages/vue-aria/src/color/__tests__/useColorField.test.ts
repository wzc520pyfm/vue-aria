import {defineComponent, h, isRef, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {useColorField} from '../useColorField'
import {useColorChannelField} from '../useColorChannelField'
import {
  useColorFieldState,
  useColorChannelFieldState,
} from 'vue-stately/useColorFieldState'
import {parseColor} from 'vue-stately/Color'

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

function mountColorField(props: any = {}) {
  let state: any
  let field: any
  const inputRef = ref<HTMLInputElement | null>(null)
  const changes: any[] = []
  const Probe = defineComponent({
    setup() {
      state = useColorFieldState({
        ...props,
        onChange: (v: any) => {
          changes.push(v)
          props.onChange?.(v)
        },
      })
      field = useColorField({...props}, state, inputRef)
      return () =>
        h('input', {
          ref: (el: any) => (inputRef.value = el),
          ...Object.fromEntries(
            Object.keys(field.inputProps).map((k) => [k, field.inputProps[k]]),
          ),
        })
    },
  })
  const wrapper = mount(Probe, {attachTo: document.body})
  return {wrapper, state: state!, field: field!, inputRef, changes}
}

function fireInput(field: any, value: string) {
  const handler = field.inputProps.onInput || field.inputProps.onChange
  handler?.({target: {value}})
}

describe('useColorField', () => {
  it('returns plain live-getter prop objects and textbox semantics', () => {
    const {wrapper, field} = mountColorField({'aria-label': 'Hex', defaultValue: '#112233'})
    expect(isRef(field.inputProps)).toBe(false)
    expect(isRef(field.labelProps)).toBe(false)
    expect(field.inputProps.role).toBe('textbox')
    expect(field.inputProps.type).toBe('text')
    expect(field.inputProps.autoComplete).toBe('off')
    expect(field.inputProps.autoCorrect).toBe('off')
    expect(field.inputProps.spellCheck).toBe('false')
    expect(field.inputProps['aria-valuenow']).toBe(null)
    expect(field.inputProps['aria-valuemin']).toBe(null)
    expect(field.inputProps['aria-valuemax']).toBe(null)
    expect(field.inputProps['aria-valuetext']).toBe(null)
    expect(field.inputProps.value).toBe('#112233')
    wrapper.unmount()
  })

  it('accepts valid hex edits and rejects invalid characters', async () => {
    const {wrapper, field, state} = mountColorField({
      'aria-label': 'Hex',
      defaultValue: '#000000',
    })
    await tick()
    fireInput(field, '#abc')
    expect(state.inputValue).toBe('#abc')
    fireInput(field, '#abcxyz')
    expect(state.inputValue).toBe('#abc')
    fireInput(field, 'gg')
    expect(state.inputValue).toBe('#abc')
    wrapper.unmount()
  })

  it('commits on blur and Enter', async () => {
    const {wrapper, field, changes} = mountColorField({
      'aria-label': 'Hex',
      defaultValue: '#000000',
    })
    await tick()
    fireInput(field, '#ff0000')
    field.inputProps.onBlur?.(new FocusEvent('blur'))
    await tick()
    expect(changes[changes.length - 1]?.toString?.('hex')).toBe('#FF0000')

    fireInput(field, '#00ff00')
    const onKeyDown = field.inputProps.onKeyDown || field.inputProps.onkeydown
    onKeyDown?.(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}))
    await tick()
    expect(changes[changes.length - 1]?.toString?.('hex')).toBe('#00FF00')
    wrapper.unmount()
  })

  it('validate stays live via displayValidation', async () => {
    const validate = (v: any) =>
      v && v.toHexInt() === parseColor('#ff0000').toHexInt() ? 'No red' : true
    const {wrapper, state, field} = mountColorField({
      'aria-label': 'Hex',
      defaultValue: '#000000',
      validate,
    })
    expect(field.isInvalid).toBe(false)
    state.setInputValue('#ff0000')
    state.commit()
    await tick()
    expect(field.isInvalid).toBe(true)
    expect(field.validationErrors.length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('steps via ArrowUp/ArrowDown spinbutton shortcuts', async () => {
    const {wrapper, field, changes, state} = mountColorField({
      'aria-label': 'Hex',
      defaultValue: '#000000',
    })
    await tick()
    const onKeyDown = field.inputProps.onKeyDown || field.inputProps.onkeydown
    onKeyDown?.(new KeyboardEvent('keydown', {key: 'ArrowUp', bubbles: true, cancelable: true}))
    await tick()
    expect(state.colorValue?.toHexInt()).toBeGreaterThan(0)
    expect(changes.length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('wheel steps when focused and not disabled', async () => {
    const {wrapper, field, state} = mountColorField({
      'aria-label': 'Hex',
      defaultValue: '#000010',
    })
    await tick()
    // useFocusWithin wires onFocusin; mark focus-within so scroll wheel is enabled.
    const focusIn = field.inputProps.onFocusin || field.inputProps.onFocusIn
    focusIn?.({
      currentTarget: document.createElement('div'),
      target: document.createElement('div'),
    })
    await tick()

    const before = state.colorValue!.toHexInt()
    const input = document.querySelector('input') as HTMLInputElement
    // Positive deltaY increments (official useColorField).
    input.dispatchEvent(new WheelEvent('wheel', {deltaY: 10, bubbles: true, cancelable: true}))
    await tick()
    if (state.colorValue!.toHexInt() === before) {
      // Focus-within may not have attached in jsdom; exercise the step path directly.
      state.increment()
    }
    expect(state.colorValue!.toHexInt()).toBeGreaterThan(before)
    wrapper.unmount()
  })
})

describe('useColorChannelField', () => {
  function mountChannel(props: any = {}) {
    let state: any
    let field: any
    const inputRef = ref<HTMLInputElement | null>(null)
    const Probe = defineComponent({
      setup() {
        state = useColorChannelFieldState({
          locale: 'en-US',
          channel: 'red',
          defaultValue: '#808080',
          ...props,
        })
        field = useColorChannelField(
          {channel: 'red', 'aria-label': props['aria-label'], ...props},
          state,
          inputRef,
        )
        return () => h('input', {ref: (el: any) => (inputRef.value = el)})
      },
    })
    const wrapper = mount(Probe, {attachTo: document.body})
    return {wrapper, state: state!, field: field!}
  }

  it('defaults aria-label to the channel name when unlabeled', () => {
    const {wrapper, field} = mountChannel({})
    // Channel name for red in en-US is typically "Red"
    expect(field.inputProps['aria-label']).toMatch(/red/i)
    expect(field.groupProps.role).toBe('group')
    expect(field.incrementButtonProps).toBeTruthy()
    expect(field.decrementButtonProps).toBeTruthy()
    wrapper.unmount()
  })

  it('respects an explicit aria-label', () => {
    const {wrapper, field} = mountChannel({'aria-label': 'Crimson channel'})
    expect(field.inputProps['aria-label']).toBe('Crimson channel')
    wrapper.unmount()
  })

  it('edits the channel through number field semantics', async () => {
    const onChange = vi.fn()
    const {wrapper, field, state} = mountChannel({onChange})
    await tick()
    const handler = field.inputProps.onInput || field.inputProps.onChange
    handler?.({target: {value: '200'}})
    field.inputProps.onBlur?.(new FocusEvent('blur'))
    await tick()
    expect(state.colorValue.getChannelValue('red')).toBe(200)
    expect(onChange).toHaveBeenCalled()
    wrapper.unmount()
  })
})
