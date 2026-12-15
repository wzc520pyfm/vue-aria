import {defineComponent, h, nextTick, provide, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {
  ColorArea,
  ColorAreaContext,
  ColorAreaStateContext,
  ColorField,
  ColorFieldContext,
  ColorFieldStateContext,
  ColorPicker,
  ColorPickerContext,
  ColorPickerStateContext,
  ColorSlider,
  ColorSliderContext,
  ColorSliderStateContext,
  ColorSwatch,
  ColorSwatchContext,
  ColorSwatchPicker,
  ColorSwatchPickerContext,
  ColorSwatchPickerItem,
  ColorThumb,
  ColorWheel,
  ColorWheelContext,
  ColorWheelStateContext,
  ColorWheelTrack,
  ColorWheelTrackContext,
  FieldError,
  Form,
  Group,
  Input,
  Label,
  SliderOutput,
  SliderTrack,
  Text,
  parseColor,
  getColorChannels,
} from 'vue-aria-components'
import * as ColorFieldEntry from 'vue-aria-components/ColorField'
import * as ColorSliderEntry from 'vue-aria-components/ColorSlider'
import * as ColorThumbEntry from 'vue-aria-components/ColorThumb'
import * as ColorAreaEntry from 'vue-aria-components/ColorArea'
import * as ColorWheelEntry from 'vue-aria-components/ColorWheel'
import * as ColorSwatchEntry from 'vue-aria-components/ColorSwatch'
import * as ColorSwatchPickerEntry from 'vue-aria-components/ColorSwatchPicker'
import * as ColorPickerEntry from 'vue-aria-components/ColorPicker'

function mountInDoc(component: any, options: any = {}) {
  return mount(component, {attachTo: document.body, ...options})
}

async function tick(n = 2) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

function rect() {
  return {
    top: 0,
    left: 0,
    width: 100,
    height: 100,
    right: 100,
    bottom: 100,
    x: 0,
    y: 0,
    toJSON() {
      return {}
    },
  }
}

function pointer(
  type: string,
  target: EventTarget,
  init: PointerEventInit & {pageX?: number; pageY?: number} = {},
) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    ...init,
  })
  if (init.pageX != null) Object.defineProperty(event, 'pageX', {value: init.pageX})
  if (init.pageY != null) Object.defineProperty(event, 'pageY', {value: init.pageY})
  target.dispatchEvent(event)
}

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('Color family public surface', () => {
  it('exports Symbol.for context identity across root and subpaths', async () => {
    expect(ColorFieldContext).toBe(Symbol.for('vue-aria-components.ColorFieldContext'))
    expect(ColorFieldStateContext).toBe(Symbol.for('vue-aria-components.ColorFieldStateContext'))
    expect(ColorFieldEntry.ColorFieldContext).toBe(ColorFieldContext)
    expect(ColorFieldEntry.ColorFieldStateContext).toBe(ColorFieldStateContext)
    expect(ColorFieldEntry.ColorField).toBe(ColorField)

    expect(ColorSliderContext).toBe(Symbol.for('vue-aria-components.ColorSliderContext'))
    expect(ColorSliderStateContext).toBe(Symbol.for('vue-aria-components.ColorSliderStateContext'))
    expect(ColorSliderEntry.ColorSliderContext).toBe(ColorSliderContext)
    expect(ColorSliderEntry.ColorThumb).toBe(ColorThumb)

    expect(ColorThumbEntry.ColorThumb).toBe(ColorThumb)
    expect(ColorAreaEntry.ColorAreaContext).toBe(ColorAreaContext)
    expect(ColorAreaEntry.ColorThumb).toBe(ColorThumb)
    expect(ColorAreaContext).toBe(Symbol.for('vue-aria-components.ColorAreaContext'))
    expect(ColorAreaStateContext).toBe(Symbol.for('vue-aria-components.ColorAreaStateContext'))

    expect(ColorWheelContext).toBe(Symbol.for('vue-aria-components.ColorWheelContext'))
    expect(ColorWheelTrackContext).toBe(Symbol.for('vue-aria-components.ColorWheelTrackContext'))
    expect(ColorWheelStateContext).toBe(Symbol.for('vue-aria-components.ColorWheelStateContext'))
    expect(ColorWheelEntry.ColorThumb).toBe(ColorThumb)
    expect(ColorWheelEntry.ColorWheelTrack).toBe(ColorWheelTrack)

    expect(ColorSwatchContext).toBe(Symbol.for('vue-aria-components.ColorSwatchContext'))
    expect(ColorSwatchEntry.ColorSwatch).toBe(ColorSwatch)

    expect(ColorSwatchPickerContext).toBe(
      Symbol.for('vue-aria-components.ColorSwatchPickerContext'),
    )
    expect(ColorSwatchPickerEntry.ColorSwatchPickerItem).toBe(ColorSwatchPickerItem)
    expect(ColorSwatchPickerEntry.ColorSwatch).toBe(ColorSwatch)

    expect(ColorPickerContext).toBe(Symbol.for('vue-aria-components.ColorPickerContext'))
    expect(ColorPickerStateContext).toBe(Symbol.for('vue-aria-components.ColorPickerStateContext'))
    expect(ColorPickerEntry.ColorPicker).toBe(ColorPicker)

    expect(typeof parseColor).toBe('function')
    expect(typeof getColorChannels).toBe('function')
    expect(ColorFieldEntry.parseColor).toBe(parseColor)
    expect(ColorThumbEntry.parseColor).toBe(parseColor)
  })

  it('denylists FieldError / useColorPicker / useMove from Color subpaths', async () => {
    expect(ColorFieldEntry).not.toHaveProperty('FieldError')
    expect(ColorFieldEntry).not.toHaveProperty('Input')
    expect(ColorFieldEntry).not.toHaveProperty('Label')
    expect(ColorFieldEntry).not.toHaveProperty('Text')
    expect(ColorSliderEntry).not.toHaveProperty('SliderOutput')
    expect(ColorSliderEntry).not.toHaveProperty('SliderTrack')
    expect(ColorFieldEntry).not.toHaveProperty('useColorPicker')
    expect(ColorPickerEntry).not.toHaveProperty('useColorPicker')
    expect(ColorAreaEntry).not.toHaveProperty('useMove')
    expect(ColorWheelEntry).not.toHaveProperty('useMove')
  })
})

describe('ColorField', () => {
  function fieldSlots() {
    return {
      default: () => [
        h(Label as any, null, () => 'Color'),
        h(Group as any, null, () => h(Input as any)),
        h(Text as any, {slot: 'description'}, () => 'desc'),
      ],
    }
  }

  it('supports uncontrolled and controlled hex values', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorField as any,
              {
                defaultValue: '#ff0000',
                onChange: (c: any) => changes.push(c),
              },
              fieldSlots(),
            )
        },
      }),
    )
    await tick()
    const field = document.querySelector('.react-aria-ColorField') as HTMLElement
    expect(field).toBeTruthy()
    expect(field.getAttribute('data-channel')).toBe('hex')
    const input = document.querySelector('input') as HTMLInputElement
    expect(input.value.toLowerCase()).toContain('ff')
    input.focus()
    input.value = '#00ff00'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    input.dispatchEvent(new Event('change', {bubbles: true}))
    input.dispatchEvent(new FocusEvent('blur', {bubbles: true, relatedTarget: document.body}))
    await tick()
    expect(changes.length).toBeGreaterThan(0)
    expect(changes[changes.length - 1].toString('hex').toLowerCase()).toBe('#00ff00')
    wrapper.unmount()

    const value = ref(parseColor('#0000ff'))
    const ctrl = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorField as any,
              {
                value: value.value,
                onChange: (c: any) => {
                  value.value = c
                },
              },
              fieldSlots(),
            )
        },
      }),
    )
    await tick()
    expect((document.querySelector('input') as HTMLInputElement).value.toLowerCase()).toContain(
      '00f',
    )
    value.value = parseColor('#ffffff')
    await tick(3)
    expect((document.querySelector('input') as HTMLInputElement).value.toLowerCase()).toContain(
      'fff',
    )
    ctrl.unmount()
  })

  it('edits a channel field and submits via hidden input', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorField as any,
              {
                defaultValue: '#ff0000',
                channel: 'red',
                colorSpace: 'rgb',
                name: 'red-channel',
                onChange: (c: any) => changes.push(c),
              },
              fieldSlots(),
            )
        },
      }),
    )
    await tick()
    const field = document.querySelector('.react-aria-ColorField') as HTMLElement
    expect(field.getAttribute('data-channel')).toBe('red')
    const hidden = document.querySelector('input[type="hidden"]') as HTMLInputElement
    expect(hidden).toBeTruthy()
    expect(hidden.name).toBe('red-channel')
    expect(Number(hidden.value)).toBe(255)
    wrapper.unmount()
  })

  it('supports disabled and readonly', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorField as any,
              {defaultValue: '#abc', isDisabled: true, isReadOnly: true},
              fieldSlots(),
            )
        },
      }),
    )
    await tick()
    const field = document.querySelector('.react-aria-ColorField') as HTMLElement
    expect(field.getAttribute('data-disabled')).toBe('true')
    expect(field.getAttribute('data-readonly')).toBe('true')
    const input = document.querySelector('.react-aria-Input') as HTMLInputElement
    expect(input.disabled || input.readOnly).toBe(true)
  })

  it('labels via Label composition', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () => h(ColorField as any, {defaultValue: '#000'}, fieldSlots())
        },
      }),
    )
    await tick()
    expect(document.body.textContent).toContain('Color')
    expect(document.body.textContent).toContain('desc')
  })
})

describe('ColorSlider / ColorArea / ColorWheel', () => {
  it('ColorSlider keyboard and pointer basics with SliderTrack and ColorThumb', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorSlider as any,
              {
                defaultValue: '#ff0000',
                channel: 'red',
                'aria-label': 'Red',
                onChange: (c: any) => changes.push(c),
              },
              {
                default: () => [
                  h(Label as any, null, () => 'Red'),
                  h(SliderOutput as any),
                  h(SliderTrack as any, null, {
                    default: () => h(ColorThumb as any),
                  }),
                ],
              },
            )
        },
      }),
    )
    await tick()
    const root = document.querySelector('.react-aria-ColorSlider') as HTMLElement
    expect(root).toBeTruthy()
    expect(root.getAttribute('data-orientation')).toBe('horizontal')
    expect(document.querySelector('.react-aria-ColorThumb')).toBeTruthy()
    expect(document.querySelector('.react-aria-SliderTrack')).toBeTruthy()
    const input = document.querySelector('input[type="range"]') as HTMLInputElement
    expect(input).toBeTruthy()
    expect(Number(input.value)).toBe(255)

    input.focus()
    input.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}))
    input.dispatchEvent(new KeyboardEvent('keyup', {key: 'ArrowLeft', bubbles: true}))
    await tick()
    expect(changes.length).toBeGreaterThan(0)

    const track = document.querySelector('.react-aria-SliderTrack') as HTMLElement
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(rect() as any)
    pointer('pointerdown', track, {clientX: 10, clientY: 50, pageX: 10, pageY: 50})
    pointer('pointerup', track, {clientX: 10, clientY: 50, pageX: 10, pageY: 50})
    await tick()
    wrapper.unmount()
  })

  it('ColorArea keyboard and pointer with ColorThumb', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorArea as any,
              {
                defaultValue: 'hsb(0, 100%, 50%)',
                'aria-label': 'Area',
                onChange: (c: any) => changes.push(c),
              },
              {default: () => h(ColorThumb as any)},
            )
        },
      }),
    )
    await tick()
    const area = document.querySelector('.react-aria-ColorArea') as HTMLElement
    expect(area).toBeTruthy()
    expect(document.querySelector('.react-aria-ColorThumb')).toBeTruthy()
    const inputs = document.querySelectorAll('input[type="range"]')
    expect(inputs.length).toBeGreaterThanOrEqual(1)
    const x = inputs[0] as HTMLInputElement
    x.focus()
    x.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))
    x.dispatchEvent(new KeyboardEvent('keyup', {key: 'ArrowRight', bubbles: true}))
    await tick()
    expect(changes.length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('ColorWheel keyboard with track and thumb', async () => {
    const changes: any[] = []
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorWheel as any,
              {
                defaultValue: 'hsl(0, 100%, 50%)',
                outerRadius: 100,
                innerRadius: 80,
                'aria-label': 'Hue',
                onChange: (c: any) => changes.push(c),
              },
              {
                default: () => [h(ColorWheelTrack as any), h(ColorThumb as any)],
              },
            )
        },
      }),
    )
    await tick()
    expect(document.querySelector('.react-aria-ColorWheel')).toBeTruthy()
    expect(document.querySelector('.react-aria-ColorWheelTrack')).toBeTruthy()
    expect(document.querySelector('.react-aria-ColorThumb')).toBeTruthy()
    const input = document.querySelector('input[type="range"]') as HTMLInputElement
    expect(input).toBeTruthy()
    input.focus()
    input.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))
    input.dispatchEvent(new KeyboardEvent('keyup', {key: 'ArrowRight', bubbles: true}))
    await tick()
    expect(changes.length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('supports disabled ColorSlider', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorSlider as any,
              {
                defaultValue: 'hsl(0, 100%, 50%)',
                channel: 'hue',
                isDisabled: true,
                'aria-label': 'Hue',
              },
              {
                default: () =>
                  h(SliderTrack as any, null, {default: () => h(ColorThumb as any)}),
              },
            )
        },
      }),
    )
    await tick()
    const root = document.querySelector('.react-aria-ColorSlider') as HTMLElement
    expect(root.getAttribute('data-disabled')).toBe('true')
  })
})

describe('ColorSwatch / ColorSwatchPicker', () => {
  it('displays a ColorSwatch', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          return () => h(ColorSwatch as any, {color: '#ff00aa'})
        },
      }),
    )
    await tick()
    const swatch = document.querySelector('.react-aria-ColorSwatch') as HTMLElement
    expect(swatch).toBeTruthy()
    expect(swatch.getAttribute('role')).toBe('img')
    expect(swatch.style.backgroundColor).toBeTruthy()
  })

  it('selects via ColorSwatchPicker ListBox composition', async () => {
    const changes: any[] = []
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorSwatchPicker as any,
              {
                defaultValue: '#ff0000',
                onChange: (c: any) => changes.push(c),
              },
              {
                default: () => [
                  h(ColorSwatchPickerItem as any, {color: '#ff0000'}, {
                    default: () => h(ColorSwatch as any),
                  }),
                  h(ColorSwatchPickerItem as any, {color: '#00ff00'}, {
                    default: () => h(ColorSwatch as any),
                  }),
                ],
              },
            )
        },
      }),
    )
    await tick()
    const list = document.querySelector('[role="listbox"]') as HTMLElement
    expect(list).toBeTruthy()
    expect(list.className).toContain('react-aria-ColorSwatchPicker')
    expect(list.getAttribute('aria-label')).toBeTruthy()
    const options = document.querySelectorAll('[role="option"]')
    expect(options.length).toBe(2)
    ;(options[1] as HTMLElement).click()
    await tick()
    expect(changes.length).toBeGreaterThan(0)
    expect(changes[changes.length - 1].toString('hex').toLowerCase()).toBe('#00ff00')
  })
})

describe('ColorPicker sync', () => {
  it('syncs color across ColorField / ColorSlider / ColorSwatch children', async () => {
    const changes: any[] = []
    mountInDoc(
      defineComponent({
        setup() {
          return () =>
            h(
              ColorPicker as any,
              {
                defaultValue: '#ff0000',
                onChange: (c: any) => changes.push(c),
              },
              {
                default: () => [
                  h(ColorSwatch as any),
                  h(
                    ColorField as any,
                    {},
                    {
                      default: () => [h(Label as any, null, () => 'Hex'), h(Input as any)],
                    },
                  ),
                  h(
                    ColorSlider as any,
                    {channel: 'red', 'aria-label': 'Red'},
                    {
                      default: () =>
                        h(SliderTrack as any, null, {default: () => h(ColorThumb as any)}),
                    },
                  ),
                ],
              },
            )
        },
      }),
    )
    await tick()
    const swatch = document.querySelector('.react-aria-ColorSwatch') as HTMLElement
    expect(swatch).toBeTruthy()
    const input = document.querySelector('.react-aria-Input') as HTMLInputElement
    expect(input.value.toLowerCase()).toContain('ff')
    const range = document.querySelector('input[type="range"]') as HTMLInputElement
    expect(Number(range.value)).toBe(255)

    range.focus()
    range.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}))
    range.dispatchEvent(new KeyboardEvent('keyup', {key: 'ArrowLeft', bubbles: true}))
    await tick()
    expect(changes.length).toBeGreaterThan(0)
  })

  it('accepts ColorPickerContext from a parent provide', async () => {
    mountInDoc(
      defineComponent({
        setup() {
          provide(ColorPickerContext, {defaultValue: '#00ff00'})
          return () =>
            h(ColorPicker as any, {}, {
              default: () => h(ColorSwatch as any),
            })
        },
      }),
    )
    await tick()
    const swatch = document.querySelector('.react-aria-ColorSwatch') as HTMLElement
    expect(swatch.style.backgroundColor).toMatch(/0,\s*255,\s*0|lime|#0f0|rgb\(0,\s*255,\s*0\)/i)
  })
})

describe('ColorField Form/FieldError integration', () => {
  it('required + native validation inside Form: checkValidity surfaces FieldError and clears on valid input', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form'}, () => [
          h(ColorField as any, {name: 'color', isRequired: true}, () => [
            h(Label as any, () => 'Color'),
            h(Group as any, () => h(Input as any)),
            h(FieldError as any),
          ]),
        ])
      },
    }))
    await tick()

    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    const input = document.querySelector('input') as HTMLInputElement
    expect(form.checkValidity()).toBe(false)
    await tick(4)

    const field = document.querySelector('.react-aria-ColorField') as HTMLElement
    expect(field.getAttribute('data-invalid')).toBe('true')

    const err = document.querySelector('.react-aria-FieldError') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Constraints not satisfied')
    expect(err.id).toBeTruthy()
    expect(input.getAttribute('aria-describedby')!.split(' ')).toContain(err.id)

    // Type a valid value then blur -> error clears.
    input.focus()
    input.value = 'ff0'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    await tick()
    input.dispatchEvent(new FocusEvent('blur', {bubbles: true}))
    input.dispatchEvent(new Event('change', {bubbles: true}))
    await tick(10)
    await new Promise((resolve) => setTimeout(resolve, 50))
    await tick(4)

    expect(document.querySelector('.react-aria-FieldError')).toBeNull()
    wrapper.unmount()
  })

  it('does not inherit Form validationBehavior (still has required, no aria-required)', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {validationBehavior: 'aria'}, () => [
          h(ColorField as any, {name: 'color', isRequired: true}, () => [
            h(Label as any, () => 'Color'),
            h(Group as any, () => h(Input as any)),
            h(FieldError as any),
          ]),
        ])
      },
    }))
    await tick()
    const input = document.querySelector('input') as HTMLInputElement
    expect(input.hasAttribute('required')).toBe(true)
    expect(input.getAttribute('aria-required')).toBeNull()
    wrapper.unmount()
  })

  it('shows server errors from Form validationErrors', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {validationErrors: {f: 'Server says no.'}}, () => [
          h(ColorField as any, {name: 'f'}, () => [
            h(Label as any, () => 'F'),
            h(Group as any, () => h(Input as any)),
            h(FieldError as any),
          ]),
        ])
      },
    }))
    await tick(4)
    const err = document.querySelector('.react-aria-FieldError') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Server says no.')
    wrapper.unmount()
  })

  it('without Form: FieldError not rendered when valid; with isInvalid it renders content', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(ColorField as any, {}, () => [
          h(Label as any, () => 'Color'),
          h(Group as any, () => h(Input as any)),
          h(FieldError as any),
        ])
      },
    }))
    await tick()
    expect(document.querySelector('.react-aria-FieldError')).toBeNull()
    wrapper.unmount()
    document.body.replaceChildren()

    const wrapper2 = mountInDoc(defineComponent({
      setup() {
        return () => h(ColorField as any, {isInvalid: true}, () => [
          h(Label as any, () => 'Color'),
          h(Group as any, () => h(Input as any)),
          h(FieldError as any, () => 'Nope'),
        ])
      },
    }))
    await tick()
    const err = document.querySelector('.react-aria-FieldError') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Nope')
    wrapper2.unmount()
  })

  it('channel mode shows FieldError', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(ColorField as any, {channel: 'hue', defaultValue: 'hsl(0, 100%, 50%)', isInvalid: true}, () => [
          h(Label as any, () => 'Hue'),
          h(Group as any, () => h(Input as any)),
          h(FieldError as any, () => 'Bad hue'),
        ])
      },
    }))
    await tick()
    const err = document.querySelector('.react-aria-FieldError') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Bad hue')
    wrapper.unmount()
  })
})
