import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it} from 'vitest'
import {Button, FieldError, Form, Input, Label, Text, TextField} from 'vue-aria-components'

function mountInDoc(component: any, options: any = {}) {
  return mount(component, {attachTo: document.body, ...options})
}

async function tick(n = 3) {
  for (let i = 0; i < n; i++) await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 10))
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('Form', () => {
  it('supports server validation errors', async () => {
    const submitted = ref(0)
    const wrapper = mountInDoc(defineComponent({
      setup() {
        const serverErrors = ref<Record<string, string>>({})
        const onSubmit = (e: Event) => {
          e.preventDefault()
          submitted.value++
          serverErrors.value = {name: 'Invalid name.'}
        }
        return () => h(Form as any, {
          'data-testid': 'form',
          onSubmit,
          validationErrors: serverErrors.value,
        }, () => [
          h(TextField as any, {name: 'name'}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()

    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    expect(form).toBeTruthy()
    expect(form.className).toContain('react-aria-Form')

    const input = document.querySelector('input') as HTMLInputElement
    const initialDescribedBy = input.getAttribute('aria-describedby')
    expect(
      initialDescribedBy == null ||
        !initialDescribedBy.split(' ').some((id) => document.getElementById(id)?.textContent === 'Invalid name.'),
    ).toBe(true)

    // Submit to set server errors.
    form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))
    await tick(4)
    // Apply native validity and then trigger invalid/focus like checkValidity would.
    form.checkValidity()
    await tick(4)

    expect(input.getAttribute('aria-describedby')).toBeTruthy()
    const errEl = Array.from(document.querySelectorAll('[id]')).find((el) => el.textContent === 'Invalid name.') as HTMLElement | undefined
    expect(errEl).toBeTruthy()
    expect(input.getAttribute('aria-describedby')!.split(' ')).toContain(errEl!.id)
    expect(input.validity.valid).toBe(false)
    expect(document.activeElement).toBe(input)

    // Clicking/submitting again doesn't clear server errors.
    form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))
    await tick(4)
    form.checkValidity()
    await tick(4)

    expect(input.getAttribute('aria-describedby')).toBeTruthy()
    const errEl2 = Array.from(document.querySelectorAll('[id]')).find((el) => el.textContent === 'Invalid name.') as HTMLElement | undefined
    expect(errEl2).toBeTruthy()
    expect(input.getAttribute('aria-describedby')!.split(' ')).toContain(errEl2!.id)
    expect(input.validity.valid).toBe(false)
    expect(input.validity.valid).toBe(false)
    expect(document.activeElement).toBe(input)

    // User clears and types a new value then Tab => errors clear.
    input.focus()
    input.value = 'Devon'
    input.dispatchEvent(new Event('input', {bubbles: true}))
    input.dispatchEvent(new Event('change', {bubbles: true}))
    await tick(4)
    input.dispatchEvent(new FocusEvent('blur', {bubbles: true}))
    await tick(4)

    const afterDescribedBy = input.getAttribute('aria-describedby')
    expect(
      afterDescribedBy == null ||
        !afterDescribedBy.split(' ').some((id) => document.getElementById(id)?.textContent === 'Invalid name.'),
    ).toBe(true)
    expect(input.validity.valid).toBe(true)

    wrapper.unmount()
  })

  it('should use validationBehavior="native" by default', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form'}, () => [
          h(TextField as any, {name: 'name', isRequired: true}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()

    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    expect(form.className).toContain('react-aria-Form')
    expect(form.hasAttribute('novalidate')).toBe(false)

    const input = document.querySelector('input') as HTMLInputElement
    expect(input.hasAttribute('required')).toBe(true)
    expect(input.getAttribute('aria-required')).toBeNull()
    wrapper.unmount()
  })

  it('supports validationBehavior="aria"', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form', validationBehavior: 'aria'}, () => [
          h(TextField as any, {name: 'name', isRequired: true}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()

    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    expect(form.className).toContain('react-aria-Form')
    expect(form.hasAttribute('novalidate')).toBe(true)

    const input = document.querySelector('input') as HTMLInputElement
    expect(input.hasAttribute('required')).toBe(false)
    expect(input.getAttribute('aria-required')).toBe('true')
    wrapper.unmount()
  })

  it('Form element\'s validationBehavior="aria" should override Form\'s default validationBehavior="native"', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form'}, () => [
          h(TextField as any, {name: 'name', isRequired: true, validationBehavior: 'aria'}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()

    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    expect(form.hasAttribute('novalidate')).toBe(false)

    const input = document.querySelector('input') as HTMLInputElement
    expect(input.hasAttribute('required')).toBe(false)
    expect(input.getAttribute('aria-required')).toBe('true')
    wrapper.unmount()
  })

  it('Form element\'s validationBehavior="native" should override Form\'s validationBehavior="aria"', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form', validationBehavior: 'aria'}, () => [
          h(TextField as any, {name: 'name', isRequired: true, validationBehavior: 'native'}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()

    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    expect(form.hasAttribute('novalidate')).toBe(true)

    const input = document.querySelector('input') as HTMLInputElement
    expect(input.hasAttribute('required')).toBe(true)
    expect(input.getAttribute('aria-required')).toBeNull()
    wrapper.unmount()
  })

  it('supports class / attrs passthrough on the form element', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form', class: 'my-form', id: 'f1'}, () => 'Test')
      },
    }))
    await tick()
    const form = document.querySelector('[data-testid="form"]') as HTMLFormElement
    expect(form.className).toContain('my-form')
    expect(form.className).not.toContain('react-aria-Form')
    expect(form.id).toBe('f1')
    wrapper.unmount()
  })

  it('should not throw when form contains elements without validity property', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(Form as any, {'data-testid': 'form'}, () => [
          h(TextField as any, {name: 'name', isRequired: true}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()
    const form = document.querySelector('[data-testid="form"]') as any
    const input = document.querySelector('input') as HTMLInputElement

    const originalElements = form.elements
    const mockElement: any = {name: 'custom-element'} // no validity
    Object.defineProperty(form, 'elements', {
      get: () => {
        const arr = Array.from(originalElements as any) as any[]
        const result: any = {
          length: arr.length + 1,
          0: mockElement,
          [Symbol.iterator]: function* () {
            yield mockElement
            for (const el of arr) yield el
          },
        }
        for (let i = 0; i < arr.length; i++) result[i + 1] = arr[i]
        return result
      },
      configurable: true,
    })

    // Should not throw.
    form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))
    form.checkValidity()
    await tick(3)
    expect(document.activeElement).toBe(input)

    Object.defineProperty(form, 'elements', {
      get: () => originalElements,
      configurable: true,
    })
    wrapper.unmount()
  })
})
