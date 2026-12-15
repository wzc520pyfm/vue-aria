/**
 * Cross-entry identity test for Form / FieldError backfill
 * (CheckboxField, SwitchField, CheckboxGroup, RadioGroup).
 * Runs against the built `dist/*.js` artifacts in a separate Node process
 * (Vitest aliases point at source) with a jsdom DOM.
 */
import {describe, expect, it} from 'vitest'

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
const checkboxMod = await import(dist('Checkbox.js'))
const switchMod = await import(dist('Switch.js'))
const radioGroupMod = await import(dist('RadioGroup.js'))

async function tick(n = 4) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

// 1) CheckboxField: Form from dist/Form.js, CheckboxField from dist/Checkbox.js, FieldError from index
const host1 = document.createElement('div')
document.body.appendChild(host1)
createApp({
  setup() {
    return () => h(formMod.Form, {validationErrors: {terms: 'Server says no.'}}, () => [
      h(checkboxMod.CheckboxField, {name: 'terms'}, () => [
        h(checkboxMod.CheckboxButton, null, () => 'Accept'),
        h(rootMod.FieldError),
      ]),
    ])
  },
}).mount(host1)
await tick()
const err1 = host1.querySelector('.react-aria-FieldError')
const err1Text = err1 ? err1.textContent : null

// 2) SwitchField: Form from index, SwitchField from dist/Switch.js, FieldError from dist/FieldError.js
const host2 = document.createElement('div')
document.body.appendChild(host2)
createApp({
  setup() {
    return () => h(rootMod.Form, {validationErrors: {wifi: 'Server says no.'}}, () => [
      h(switchMod.SwitchField, {name: 'wifi'}, () => [
        h(switchMod.SwitchButton, null, () => 'Wi-Fi'),
        h(fieldErrorMod.FieldError),
      ]),
    ])
  },
}).mount(host2)
await tick()
const err2 = host2.querySelector('.react-aria-FieldError')
const err2Text = err2 ? err2.textContent : null

// 3) CheckboxGroup: Form from dist/Form.js, CheckboxGroup from dist/Checkbox.js, FieldError from dist/FieldError.js
const host3 = document.createElement('div')
document.body.appendChild(host3)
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
}).mount(host3)
await tick()
const err3 = host3.querySelector('.react-aria-FieldError')
const err3Text = err3 ? err3.textContent : null

// 4) RadioGroup: Form from dist/Form.js, RadioGroup from dist/RadioGroup.js, FieldError from dist/FieldError.js
const host4 = document.createElement('div')
document.body.appendChild(host4)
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
}).mount(host4)
await tick()
const err4 = host4.querySelector('.react-aria-FieldError')
const err4Text = err4 ? err4.textContent : null

console.log(JSON.stringify({ err1Text, err2Text, err3Text, err4Text }))
`

describe('built Form / FieldError backfill entries (CheckboxField, SwitchField, CheckboxGroup, RadioGroup)', () => {
  it('server errors render across entries', {timeout: 120_000}, () => {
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
      err3Text: string | null
      err4Text: string | null
    }

    expect(result.err1Text).toBe('Server says no.')
    expect(result.err2Text).toBe('Server says no.')
    expect(result.err3Text).toBe('Server says no.')
    expect(result.err4Text).toBe('Server says no.')
  })
})
