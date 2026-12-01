import {describe, expect, it} from 'vitest'
import * as vueAriaRoot from 'vue-aria'
import * as colorFieldEntry from 'vue-aria/useColorField'
import * as colorSliderEntry from 'vue-aria/useColorSlider'
import * as colorAreaEntry from 'vue-aria/useColorArea'
import * as colorWheelEntry from 'vue-aria/useColorWheel'
import * as colorSwatchEntry from 'vue-aria/useColorSwatch'

describe('vue-aria color export surface', () => {
  it('exports color hooks from the root and dedicated subpaths', () => {
    expect(typeof vueAriaRoot.useColorField).toBe('function')
    expect(typeof vueAriaRoot.useColorChannelField).toBe('function')
    expect(typeof vueAriaRoot.useColorSlider).toBe('function')
    expect(typeof vueAriaRoot.useColorArea).toBe('function')
    expect(typeof vueAriaRoot.useColorWheel).toBe('function')
    expect(typeof vueAriaRoot.useColorSwatch).toBe('function')

    expect(typeof colorFieldEntry.useColorField).toBe('function')
    expect(typeof colorFieldEntry.useColorChannelField).toBe('function')
    expect(typeof colorSliderEntry.useColorSlider).toBe('function')
    expect(typeof colorAreaEntry.useColorArea).toBe('function')
    expect(typeof colorWheelEntry.useColorWheel).toBe('function')
    expect(typeof colorSwatchEntry.useColorSwatch).toBe('function')
  })

  it('keeps useColorChannelField on the useColorField entry only', () => {
    expect(colorFieldEntry.useColorChannelField).toBe(vueAriaRoot.useColorChannelField)
    // Color slider/area/wheel/swatch entries must not re-export the channel field.
    expect(colorSliderEntry as Record<string, unknown>).not.toHaveProperty('useColorChannelField')
    expect(colorAreaEntry as Record<string, unknown>).not.toHaveProperty('useColorChannelField')
    expect(colorWheelEntry as Record<string, unknown>).not.toHaveProperty('useColorChannelField')
    expect(colorSwatchEntry as Record<string, unknown>).not.toHaveProperty('useColorChannelField')
  })

  it('does not export useColorPicker or publicize useMove / useColorAreaGradient', () => {
    expect(vueAriaRoot as Record<string, unknown>).not.toHaveProperty('useColorPicker')
    expect(vueAriaRoot as Record<string, unknown>).not.toHaveProperty('useMove')
    expect(vueAriaRoot as Record<string, unknown>).not.toHaveProperty('useColorAreaGradient')
    expect(vueAriaRoot as Record<string, unknown>).not.toHaveProperty('focusWithoutScrolling')

    expect(colorFieldEntry as Record<string, unknown>).not.toHaveProperty('useColorPicker')
    expect(colorFieldEntry as Record<string, unknown>).not.toHaveProperty('useMove')
    expect(colorAreaEntry as Record<string, unknown>).not.toHaveProperty('useColorAreaGradient')
  })
})
