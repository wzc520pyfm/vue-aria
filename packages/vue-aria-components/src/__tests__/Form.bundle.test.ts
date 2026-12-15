/**
 * Cross-entry identity test for Form / FieldError built dist entries.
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
const textFieldMod = await import(dist('TextField.js'))

async function tick(n = 4) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

// 1) Context identity across entries (where exported).
const formContextSame = rootMod.FormContext === formMod.FormContext
const fieldErrorContextSame = rootMod.FieldErrorContext === fieldErrorMod.FieldErrorContext

// 2) Form from Form.js + TextField from index.js + FieldError from FieldError.js
const host1 = document.createElement('div')
document.body.appendChild(host1)
createApp({
  setup() {
    return () => h(formMod.Form, {
      validationErrors: {name: 'Bad name'},
    }, () => [
      h(rootMod.TextField, {name: 'name'}, () => [
        h(rootMod.Label, () => 'Name'),
        h(rootMod.Input),
        h(fieldErrorMod.FieldError),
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

// 3) Reverse mix: Form from index.js + TextField from TextField.js + FieldError from index.js
const host2 = document.createElement('div')
document.body.appendChild(host2)
createApp({
  setup() {
    return () => h(rootMod.Form, {
      validationErrors: {name: 'Bad name'},
    }, () => [
      h(textFieldMod.TextField, {name: 'name'}, () => [
        h(rootMod.Label, () => 'Name'),
        h(rootMod.Input),
        h(rootMod.FieldError),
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

// 4) FormContext identity: Form from dist with validationBehavior 'aria' and a
// required TextField from another entry asserts aria-required.
const host3 = document.createElement('div')
document.body.appendChild(host3)
createApp({
  setup() {
    return () => h(formMod.Form, {
      validationBehavior: 'aria',
    }, () => [
      h(textFieldMod.TextField, {name: 'name', isRequired: true}, () => [
        h(rootMod.Label, () => 'Name'),
        h(rootMod.Input),
        h(rootMod.FieldError),
      ]),
    ])
  },
}).mount(host3)
await tick()
const input3 = host3.querySelector('input')
const ariaRequired3 = input3 ? input3.getAttribute('aria-required') : null
const hasNativeRequired3 = input3 ? input3.hasAttribute('required') : null

console.log(JSON.stringify({
  formContextSame,
  fieldErrorContextSame,
  err1Text,
  err2Text,
  ariaRequired3,
  hasNativeRequired3,
}))
`

describe('built Form / FieldError entries', () => {
  it('share context identity across entries and wire server errors / validation behavior', {timeout: 300_000}, () => {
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
        formContextSame: boolean
        fieldErrorContextSame: boolean
        err1Text: string | null
        err2Text: string | null
        ariaRequired3: string | null
        hasNativeRequired3: boolean | null
      }

      expect(result.formContextSame).toBe(true)
      expect(result.fieldErrorContextSame).toBe(true)
      expect(result.err1Text).toBe('Bad name')
      expect(result.err2Text).toBe('Bad name')
      expect(result.ariaRequired3).toBe('true')
      expect(result.hasNativeRequired3).toBe(false)
    } finally {
      release()
    }
  })
})
