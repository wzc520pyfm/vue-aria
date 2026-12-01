import {defineComponent, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {parseColor, getColorChannels} from 'vue-stately/Color'
import {
  useColorFieldState,
  useColorChannelFieldState,
} from 'vue-stately/useColorFieldState'
import {useColorSliderState} from 'vue-stately/useColorSliderState'
import {useColorAreaState} from 'vue-stately/useColorAreaState'
import {useColorWheelState} from 'vue-stately/useColorWheelState'
import {useColorPickerState} from 'vue-stately/useColorPickerState'

function mountHook<T>(factory: () => T) {
  let state: T | undefined
  const Probe = defineComponent({
    setup() {
      state = factory()
      return () => null
    },
  })
  const wrapper = mount(Probe)
  return {state: state!, wrapper}
}

describe('parseColor / getColorChannels', () => {
  it('parses hex, rgb, hsl, and hsb', () => {
    expect(parseColor('#ff0000').toString('hex')).toBe('#FF0000')
    expect(parseColor('rgb(0, 128, 255)').getChannelValue('green')).toBe(128)
    expect(parseColor('hsl(120, 100%, 50%)').getColorSpace()).toBe('hsl')
    expect(parseColor('hsb(240, 100%, 100%)').getColorSpace()).toBe('hsb')
  })

  it('throws on invalid color strings', () => {
    expect(() => parseColor('not-a-color')).toThrow(/Invalid color value/)
  })

  it('returns channels for each color space', () => {
    expect(getColorChannels('rgb')).toEqual(['red', 'green', 'blue'])
    expect(getColorChannels('hsl')).toEqual(['hue', 'saturation', 'lightness'])
    expect(getColorChannels('hsb')).toEqual(['hue', 'saturation', 'brightness'])
  })

  it('reads and writes channels', () => {
    const color = parseColor('#336699')
    expect(color.getChannelValue('red')).toBe(0x33)
    expect(color.getChannelValue('green')).toBe(0x66)
    expect(color.getChannelValue('blue')).toBe(0x99)
    const next = color.withChannelValue('red', 0xff)
    expect(next.getChannelValue('red')).toBe(0xff)
    expect(next.toString('hex')).toBe('#FF6699')
  })

  it('converts between color spaces', () => {
    const rgb = parseColor('#ff0000')
    const hsl = rgb.toFormat('hsl')
    expect(hsl.getColorSpace()).toBe('hsl')
    expect(hsl.getChannelValue('hue')).toBe(0)
    expect(hsl.toFormat('rgb').toString('hex')).toBe('#FF0000')
  })
})

describe('useColorFieldState', () => {
  it('supports uncontrolled defaultValue and commit', () => {
    const onChange = vi.fn()
    const {state, wrapper} = mountHook(() =>
      useColorFieldState({defaultValue: '#112233', onChange}),
    )
    expect(state.colorValue?.toString('hex')).toBe('#112233')
    expect(state.inputValue).toBe('#112233')
    state.setInputValue('ff0000')
    state.commit()
    expect(onChange).toHaveBeenCalled()
    expect(state.colorValue?.toString('hex')).toBe('#FF0000')
    expect(state.inputValue).toBe('#FF0000')
    wrapper.unmount()
  })

  it('keeps controlled value live (not snapshotted at setup)', async () => {
    const value = ref('#000000')
    const {state, wrapper} = mountHook(() => useColorFieldState({value}))
    expect(state.colorValue?.toString('hex')).toBe('#000000')
    value.value = '#abcdef'
    await wrapper.vm.$nextTick()
    expect(state.colorValue?.toString('hex')).toBe('#ABCDEF')
    expect(state.inputValue).toBe('#ABCDEF')
    wrapper.unmount()
  })

  it('validate accepts partial hex input', () => {
    const {state, wrapper} = mountHook(() => useColorFieldState({defaultValue: '#000000'}))
    expect(state.validate('')).toBe(true)
    expect(state.validate('#abc')).toBe(true)
    expect(state.validate('gg')).toBe(false)
    wrapper.unmount()
  })

  it('increments the hex color value', () => {
    const {state, wrapper} = mountHook(() => useColorFieldState({defaultValue: '#000000'}))
    state.increment()
    expect(state.colorValue?.toHexInt()).toBe(1)
    wrapper.unmount()
  })

  it('resets invalid input on commit', () => {
    const {state, wrapper} = mountHook(() => useColorFieldState({defaultValue: '#abcdef'}))
    state.setInputValue('zzzzzz')
    state.commit()
    expect(state.inputValue).toBe('#ABCDEF')
    expect(state.colorValue?.toString('hex')).toBe('#ABCDEF')
    wrapper.unmount()
  })
})

describe('useColorChannelFieldState', () => {
  it('edits a single channel via the number field', () => {
    const onChange = vi.fn()
    const {state, wrapper} = mountHook(() =>
      useColorChannelFieldState({
        locale: 'en-US',
        channel: 'red',
        defaultValue: '#000000',
        onChange,
      }),
    )
    expect(state.colorValue.getChannelValue('red')).toBe(0)
    expect(state.numberValue).toBe(0)
    state.setNumberValue(128)
    expect(onChange).toHaveBeenCalled()
    expect(state.colorValue.getChannelValue('red')).toBe(128)
    wrapper.unmount()
  })

  it('converts into the requested colorSpace', () => {
    const {state, wrapper} = mountHook(() =>
      useColorChannelFieldState({
        locale: 'en-US',
        channel: 'hue',
        colorSpace: 'hsl',
        defaultValue: '#ff0000',
      }),
    )
    expect(state.colorValue.getColorSpace()).toBe('hsl')
    expect(state.colorValue.getChannelValue('hue')).toBe(0)
    wrapper.unmount()
  })
})

describe('useColorSliderState', () => {
  it('adjusts a channel through the slider', () => {
    const onChange = vi.fn()
    const {state, wrapper} = mountHook(() =>
      useColorSliderState({
        locale: 'en-US',
        channel: 'red',
        defaultValue: '#000000',
        onChange,
      }),
    )
    expect(state.value.getChannelValue('red')).toBe(0)
    state.setThumbValue(0, 200)
    expect(onChange).toHaveBeenCalled()
    expect(state.value.getChannelValue('red')).toBe(200)
    expect(state.getDisplayColor().getChannelValue('alpha')).toBe(1)
    wrapper.unmount()
  })

  it('requires value or defaultValue', () => {
    expect(() =>
      useColorSliderState({locale: 'en-US', channel: 'red'} as any),
    ).toThrow(/requires a value or defaultValue/)
  })
})

describe('useColorAreaState', () => {
  it('adjusts two channels', () => {
    const onChange = vi.fn()
    const {state, wrapper} = mountHook(() =>
      useColorAreaState({
        defaultValue: 'hsl(0, 100%, 50%)',
        xChannel: 'saturation',
        yChannel: 'lightness',
        onChange,
      }),
    )
    expect(state.channels.xChannel).toBe('saturation')
    expect(state.channels.yChannel).toBe('lightness')
    expect(state.xValue).toBe(100)
    expect(state.yValue).toBe(50)
    state.setXValue(40)
    expect(onChange).toHaveBeenCalled()
    expect(state.xValue).toBe(40)
    state.setColorFromPoint(0.5, 0.5)
    expect(state.xValue).toBe(50)
    expect(state.yValue).toBe(50)
    wrapper.unmount()
  })
})

describe('useColorWheelState', () => {
  it('adjusts hue', () => {
    const onChange = vi.fn()
    const {state, wrapper} = mountHook(() =>
      useColorWheelState({
        defaultValue: 'hsl(0, 100%, 50%)',
        onChange,
      }),
    )
    expect(state.hue).toBe(0)
    state.setHue(90)
    expect(onChange).toHaveBeenCalled()
    expect(state.hue).toBe(90)
    state.increment(15)
    expect(state.hue).toBe(105)
    const display = state.getDisplayColor()
    expect(display.getChannelValue('saturation')).toBe(100)
    expect(display.getChannelValue('lightness')).toBe(50)
    wrapper.unmount()
  })

  it('converts non-hsl/hsb values to hsl', () => {
    const {state, wrapper} = mountHook(() =>
      useColorWheelState({defaultValue: '#00ff00'}),
    )
    expect(state.value.getColorSpace()).toBe('hsl')
    expect(state.hue).toBe(120)
    wrapper.unmount()
  })
})

describe('useColorPickerState', () => {
  it('syncs color for uncontrolled and controlled usage', async () => {
    const onChange = vi.fn()
    const uncontrolled = mountHook(() =>
      useColorPickerState({defaultValue: '#112233', onChange}),
    )
    expect(uncontrolled.state.color.toString('hex')).toBe('#112233')
    uncontrolled.state.setColor(parseColor('#ff0000'))
    expect(onChange).toHaveBeenCalled()
    expect(uncontrolled.state.color.toString('hex')).toBe('#FF0000')
    uncontrolled.wrapper.unmount()

    const value = ref('#abcdef')
    const controlled = mountHook(() => useColorPickerState({value}))
    expect(controlled.state.color.toString('hex')).toBe('#ABCDEF')
    value.value = '#0000ff'
    await controlled.wrapper.vm.$nextTick()
    expect(controlled.state.color.toString('hex')).toBe('#0000FF')
    controlled.wrapper.unmount()
  })

  it('defaults to black when no value is provided', () => {
    const {state, wrapper} = mountHook(() => useColorPickerState({}))
    expect(state.color.toString('hex')).toBe('#000000')
    wrapper.unmount()
  })
})
