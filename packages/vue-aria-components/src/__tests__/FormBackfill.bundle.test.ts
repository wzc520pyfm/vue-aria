/**
 * Cross-entry identity test for Form / FieldError backfill
 * (NumberField, ColorField, CheckboxField, SwitchField, CheckboxGroup, RadioGroup).
 * Runs against the built `dist/*.js` artifacts in a separate Node process
 * (Vitest aliases point at source) with a jsdom DOM.
 */
import {describe, expect, it} from 'vitest'
import {acquireBundleBuildLock} from './bundleBuildLock'

const nodeChild = 'node:child_process'
const nodeFs = 'node:fs'
const nodePath = 'node:path'
const [{execFileSync}, {rmSync}, {join}] = await Promise.all([
  import(nodeChild) as Promise<{execFileSync: (file: string, args: string[], options: Record<string, unknown>) => string}>,
  import(nodeFs) as Promise<{rmSync: (path: string, options: {recursive: boolean, force: boolean}) => void}>,
  import(nodePath) as Promise<{join: (...parts: string[]) => string}>,
])
const proc = (globalThis as unknown as {process: {cwd: () => string, execPath: string}}).process
const repoRoot = proc.cwd()

const consumer = `
import {JSDOM} from 'jsdom'
import {pathToFileURL} from 'node:url'

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url: 'http://localhost/'})
const w = dom.window
globalThis.window = w
globalThis.document = w.document
globalThis.HTMLElement = w.HTMLElement
globalThis.HTMLInputElement = w.HTMLInputElement
globalThis.HTMLTextAreaElement = w.HTMLTextAreaElement
globalThis.HTMLFormElement = w.HTMLFormElement
globalThis.Element = w.Element
globalThis.Node = w.Node
globalThis.SVGElement = w.SVGElement
globalThis.MutationObserver = w.MutationObserver
globalThis.getComputedStyle = w.getComputedStyle.bind(w)
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0)
globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
globalThis.Event = w.Event
globalThis.FocusEvent = w.FocusEvent
globalThis.KeyboardEvent = w.KeyboardEvent
globalThis.MouseEvent = w.MouseEvent

const {createApp, h, nextTick} = await import('vue')

const dist = (name) => pathToFileURL(process.cwd() + '/packages/vue-aria-components/dist/' + name).href
const rootMod = await import(dist('index.js'))
const formMod = await import(dist('Form.js'))
const fieldErrorMod = await import(dist('FieldError.js'))
const numberFieldMod = await import(dist('NumberField.js'))
const colorFieldMod = await import(dist('ColorField.js'))
const checkboxMod = await import(dist('Checkbox.js'))
const switchMod = await import(dist('Switch.js'))
const radioGroupMod = await import(dist('RadioGroup.js'))
const dateFieldMod = await import(dist('DateField.js'))
const timeFieldMod = await import(dist('TimeField.js'))

async function tick(n = 4) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

// 1) Server errors render in FieldError for NumberField across entries
// (Form from dist/Form.js, NumberField from dist/NumberField.js, FieldError from index)
const host1 = document.createElement('div')
document.body.appendChild(host1)
createApp({
  setup() {
    return () => h(formMod.Form, {
      validationErrors: {qty: 'Server says no.'},
    }, () => [
      h(numberFieldMod.NumberField, {name: 'qty'}, () => [
        h(rootMod.Label, () => 'Qty'),
        h(rootMod.Group, () => [
          h(rootMod.Input),
        ]),
        h(rootMod.FieldError),
      ]),
    ])
  },
}).mount(host1)
await tick()
const form1 = host1.querySelector('form')
form1.checkValidity()
await tick()
const err1 = host1.querySelector('.react-aria-FieldError')
const err1Text = err1 ? err1.textContent : null

// 2) Server errors render in FieldError for ColorField across different entries
// (Form from index.js, ColorField from dist/ColorField.js, FieldError from dist/FieldError.js)
const host2 = document.createElement('div')
document.body.appendChild(host2)
createApp({
  setup() {
    return () => h(rootMod.Form, {
      validationErrors: {color: 'Server says no.'},
    }, () => [
      h(colorFieldMod.ColorField, {name: 'color'}, () => [
        h(rootMod.Label, () => 'Color'),
        h(rootMod.Group, () => [h(rootMod.Input)]),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host2)
await tick()
const form2 = host2.querySelector('form')
form2.checkValidity()
await tick()
const err2 = host2.querySelector('.react-aria-FieldError')
const err2Text = err2 ? err2.textContent : null

// 3) NumberField inherits Form validationBehavior="aria" across entries (aria-required)
const host3 = document.createElement('div')
document.body.appendChild(host3)
createApp({
  setup() {
    return () => h(formMod.Form, {
      validationBehavior: 'aria',
    }, () => [
      h(numberFieldMod.NumberField, {name: 'n', isRequired: true}, () => [
        h(rootMod.Label, () => 'N'),
        h(rootMod.Group, () => [h(rootMod.Input)]),
        h(rootMod.FieldError),
      ]),
    ])
  },
}).mount(host3)
await tick()
const input3 = host3.querySelector('input')
const numberAriaRequired = input3 ? input3.getAttribute('aria-required') : null
const numberHasNativeRequired = input3 ? input3.hasAttribute('required') : null

// 4) ColorField does NOT inherit Form validationBehavior="aria" (still required)
const host4 = document.createElement('div')
document.body.appendChild(host4)
createApp({
  setup() {
    return () => h(formMod.Form, {
      validationBehavior: 'aria',
    }, () => [
      h(colorFieldMod.ColorField, {name: 'c', isRequired: true}, () => [
        h(rootMod.Label, () => 'C'),
        h(rootMod.Group, () => [h(rootMod.Input)]),
        h(rootMod.FieldError),
      ]),
    ])
  },
}).mount(host4)
await tick()
const input4 = host4.querySelector('input')
const colorAriaRequired = input4 ? input4.getAttribute('aria-required') : null
const colorHasNativeRequired = input4 ? input4.hasAttribute('required') : null

// 5) CheckboxField: Form from dist/Form.js, CheckboxField from dist/Checkbox.js, FieldError from index
const host5 = document.createElement('div')
document.body.appendChild(host5)
createApp({
  setup() {
    return () => h(formMod.Form, {validationErrors: {terms: 'Server says no.'}}, () => [
      h(checkboxMod.CheckboxField, {name: 'terms'}, () => [
        h(checkboxMod.CheckboxButton, null, () => 'Accept'),
        h(rootMod.FieldError),
      ]),
    ])
  },
}).mount(host5)
await tick()
const err5 = host5.querySelector('.react-aria-FieldError')
const err5Text = err5 ? err5.textContent : null

// 6) SwitchField: Form from index, SwitchField from dist/Switch.js, FieldError from dist/FieldError.js
const host6 = document.createElement('div')
document.body.appendChild(host6)
createApp({
  setup() {
    return () => h(rootMod.Form, {validationErrors: {wifi: 'Server says no.'}}, () => [
      h(switchMod.SwitchField, {name: 'wifi'}, () => [
        h(switchMod.SwitchButton, null, () => 'Wi-Fi'),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host6)
await tick()
const err6 = host6.querySelector('.react-aria-FieldError')
const err6Text = err6 ? err6.textContent : null

// 7) CheckboxGroup: Form from dist/Form.js, CheckboxGroup from dist/Checkbox.js, FieldError from dist/FieldError.js
const host7 = document.createElement('div')
document.body.appendChild(host7)
createApp({
  setup() {
    return () => h(formMod.Form, {validationErrors: {agree: 'Server says no.'}}, () => [
      h(checkboxMod.CheckboxGroup, {name: 'agree'}, () => [
        h(rootMod.Label, () => 'Agree'),
        h(checkboxMod.Checkbox, {value: 'terms'}, () => 'Terms'),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host7)
await tick()
const err7 = host7.querySelector('.react-aria-FieldError')
const err7Text = err7 ? err7.textContent : null

// 8) RadioGroup: Form from dist/Form.js, RadioGroup from dist/RadioGroup.js, FieldError from dist/FieldError.js
const host8 = document.createElement('div')
document.body.appendChild(host8)
createApp({
  setup() {
    return () => h(formMod.Form, {validationErrors: {pet: 'Server says no.'}}, () => [
      h(radioGroupMod.RadioGroup, {name: 'pet'}, () => [
        h(rootMod.Label, () => 'Pet'),
        h(radioGroupMod.Radio, {value: 'dogs'}, () => 'Dogs'),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host8)
await tick()
const err8 = host8.querySelector('.react-aria-FieldError')
const err8Text = err8 ? err8.textContent : null

// 9) DateField: Form from dist/Form.js, DateField from dist/DateField.js, FieldError from dist/FieldError.js
const host9 = document.createElement('div')
document.body.appendChild(host9)
createApp({
  setup() {
    return () => h(formMod.Form, {validationErrors: {date: 'Server says no.'}}, () => [
      h(dateFieldMod.DateField, {name: 'date'}, () => [
        h(rootMod.Label, () => 'Date'),
        h(dateFieldMod.DateInput, null, {default: (segment) => h(dateFieldMod.DateSegment, {segment})}),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host9)
await tick()
const err9 = host9.querySelector('.react-aria-FieldError')
const err9Text = err9 ? err9.textContent : null

// 10) TimeField: Form from index, TimeField from dist/TimeField.js, FieldError from dist/FieldError.js
const host10 = document.createElement('div')
document.body.appendChild(host10)
createApp({
  setup() {
    return () => h(rootMod.Form, {validationErrors: {time: 'Server says no.'}}, () => [
      h(timeFieldMod.TimeField, {name: 'time'}, () => [
        h(rootMod.Label, () => 'Time'),
        h(dateFieldMod.DateInput, null, {default: (segment) => h(dateFieldMod.DateSegment, {segment})}),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host10)
await tick()
const err10 = host10.querySelector('.react-aria-FieldError')
const err10Text = err10 ? err10.textContent : null

console.log(JSON.stringify({
  err1Text,
  err2Text,
  numberAriaRequired,
  numberHasNativeRequired,
  colorAriaRequired,
  colorHasNativeRequired,
  err5Text,
  err6Text,
  err7Text,
  err8Text,
  err9Text,
  err10Text,
}))
`

describe('built Form / FieldError backfill entries (NumberField, ColorField, CheckboxField, SwitchField, CheckboxGroup, RadioGroup)', () => {
  it('server errors render and validationBehavior inheritance matches official behavior', {timeout: 300_000}, () => {
    const release = acquireBundleBuildLock()
    try {
      for (const pkg of ['vue-stately', 'vue-aria', 'vue-aria-components']) {
        rmSync(join(repoRoot, 'packages', pkg, 'dist'), {recursive: true, force: true})
      }
      execFileSync('pnpm', ['build'], {cwd: repoRoot, stdio: 'inherit'})

      const output = execFileSync(proc.execPath, ['--input-type=module'], {
        cwd: repoRoot,
        input: consumer,
        encoding: 'utf8',
        env: {...(proc as any).env},
      })

      const result = JSON.parse(output.trim().split('\n').at(-1)!) as {
        err1Text: string | null
        err2Text: string | null
        numberAriaRequired: string | null
        numberHasNativeRequired: boolean | null
        colorAriaRequired: string | null
        colorHasNativeRequired: boolean | null
        err5Text: string | null
        err6Text: string | null
        err7Text: string | null
        err8Text: string | null
        err9Text: string | null
        err10Text: string | null
      }

      expect(result.err1Text).toBe('Server says no.')
      expect(result.err2Text).toBe('Server says no.')
      expect(result.numberAriaRequired).toBe('true')
      expect(result.numberHasNativeRequired).toBe(false)
      expect(result.colorAriaRequired).toBeNull()
      expect(result.colorHasNativeRequired).toBe(true)
      expect(result.err5Text).toBe('Server says no.')
      expect(result.err6Text).toBe('Server says no.')
      expect(result.err7Text).toBe('Server says no.')
      expect(result.err8Text).toBe('Server says no.')
      expect(result.err9Text).toBe('Server says no.')
      expect(result.err10Text).toBe('Server says no.')
    } finally {
      release()
    }
  })
})
