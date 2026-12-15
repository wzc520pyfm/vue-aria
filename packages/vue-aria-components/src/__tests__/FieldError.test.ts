import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it} from 'vitest'
import {FieldError, Form, Input, Label, TextArea, TextField} from 'vue-aria-components'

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

describe('FieldError', () => {
  it('supports data attributes passed as props', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(TextField as any, {isInvalid: true}, () => [
          h(Label as any, () => 'Email'),
          h(Input as any),
          h(FieldError as any, {'data-testid': 'testid'}, () => 'An error'),
        ])
      },
    }))
    await tick()
    const element = document.querySelector('[data-testid="testid"]') as HTMLElement
    expect(element).toBeTruthy()
    expect(element.textContent).toBe('An error')
    wrapper.unmount()
  })

  it('renders as span by default', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(TextField as any, {isInvalid: true}, () => [
          h(Label as any, () => 'Email'),
          h(Input as any),
          h(FieldError as any, () => 'An error'),
        ])
      },
    }))
    await tick()
    const element = Array.from(document.querySelectorAll('span')).find((el) => el.textContent === 'An error') as HTMLElement
    expect(element).toBeTruthy()
    expect(element.tagName).toBe('SPAN')
    wrapper.unmount()
  })

  it('supports elementType prop', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h(TextField as any, {isInvalid: true}, () => [
          h(Label as any, () => 'Email'),
          h(Input as any),
          h(FieldError as any, {elementType: 'div'}, () => 'An error'),
        ])
      },
    }))
    await tick()
    const element = Array.from(document.querySelectorAll('div')).find((el) => el.textContent === 'An error') as HTMLElement
    expect(element).toBeTruthy()
    expect(element.tagName).toBe('DIV')
    wrapper.unmount()
  })

  it('is not rendered when field is valid, and without children shows validationErrors.join(" ")', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        const serverErrors = ref<Record<string, string[]>>({})
        const submit = (e: Event) => {
          e.preventDefault()
          serverErrors.value = {name: ['Bad', 'Worse']}
        }
        return () => h(Form as any, {validationErrors: serverErrors.value, onSubmit: submit}, () => [
          h(TextField as any, {name: 'name'}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any, {'data-testid': 'err'}),
          ]),
          h('button', {type: 'submit'}, 'Submit'),
        ])
      },
    }))
    await tick()
    expect(document.querySelector('[data-testid="err"]')).toBeNull()

    const form = document.querySelector('form') as HTMLFormElement
    form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}))
    await tick(4)
    form.checkValidity()
    await tick(4)

    const err = document.querySelector('[data-testid="err"]') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Bad Worse')
    wrapper.unmount()
  })

  it('gets the slot="errorMessage" id and is referenced by the input aria-describedby', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        const serverErrors = ref<Record<string, string>>({name: 'Invalid name.'})
        return () => h(Form as any, {validationErrors: serverErrors.value}, () => [
          h(TextField as any, {name: 'name'}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any, {'data-testid': 'err'}),
          ]),
        ])
      },
    }))
    await tick(4)
    // Server errors are included in displayValidation (native), so FieldError renders immediately.
    const input = document.querySelector('input') as HTMLInputElement
    const err = document.querySelector('[data-testid="err"]') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.getAttribute('id')).toBeTruthy()
    const describedBy = input.getAttribute('aria-describedby') || ''
    expect(describedBy.split(' ').includes(err.id)).toBe(true)
    wrapper.unmount()
  })

  it('works with TextArea', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        const serverErrors = ref<Record<string, string>>({bio: 'Too short'})
        return () => h(Form as any, {validationErrors: serverErrors.value}, () => [
          h(TextField as any, {name: 'bio'}, () => [
            h(Label as any, () => 'Bio'),
            h(TextArea as any),
            h(FieldError as any, {'data-testid': 'err'}),
          ]),
        ])
      },
    }))
    await tick(4)
    const textarea = document.querySelector('textarea') as HTMLTextAreaElement
    expect(textarea).toBeTruthy()
    // Trigger display by checkValidity
    const form = document.querySelector('form') as HTMLFormElement
    form.checkValidity()
    await tick(4)
    const err = document.querySelector('[data-testid="err"]') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Too short')
    const describedBy = textarea.getAttribute('aria-describedby') || ''
    expect(describedBy.split(' ').includes(err.id)).toBe(true)
    wrapper.unmount()
  })

  it('supports name as string array for server errors', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        const serverErrors = ref<Record<string, string>>({first: 'Bad first', last: 'Bad last'})
        return () => h(Form as any, {validationErrors: serverErrors.value}, () => [
          h(TextField as any, {name: ['first', 'last'] as any}, () => [
            h(Label as any, () => 'Name'),
            h(Input as any),
            h(FieldError as any, {'data-testid': 'err'}),
          ]),
        ])
      },
    }))
    await tick(4)
    const form = document.querySelector('form') as HTMLFormElement
    form.checkValidity()
    await tick(4)
    const err = document.querySelector('[data-testid="err"]') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Bad first Bad last')
    wrapper.unmount()
  })

  it('TextField without any Form behaves as before', async () => {
    const wrapper = mountInDoc(defineComponent({
      setup() {
        return () => h('div', [
          h(TextField as any, {name: 'a', isRequired: true, 'data-testid': 'native'}, () => [
            h(Label as any, () => 'A'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h(TextField as any, {name: 'b', isRequired: true, validationBehavior: 'aria', 'data-testid': 'aria'}, () => [
            h(Label as any, () => 'B'),
            h(Input as any),
            h(FieldError as any),
          ]),
          h(TextField as any, {name: 'c', isInvalid: true, 'data-testid': 'invalid'}, () => [
            h(Label as any, () => 'C'),
            h(Input as any),
            h(FieldError as any, () => 'Nope'),
          ]),
        ])
      },
    }))
    await tick()

    const inputs = Array.from(document.querySelectorAll('input')) as HTMLInputElement[]
    const [nativeInput, ariaInput, invalidInput] = inputs

    // Native default: required attribute, no aria-required.
    expect(nativeInput.hasAttribute('required')).toBe(true)
    expect(nativeInput.getAttribute('aria-required')).toBeNull()

    // aria validationBehavior: aria-required, no native required.
    expect(ariaInput.getAttribute('aria-required')).toBe('true')
    expect(ariaInput.hasAttribute('required')).toBe(false)

    // isInvalid shows FieldError content.
    const field = document.querySelector('[data-testid="invalid"]') as HTMLElement
    const err = field.querySelector('.react-aria-FieldError') as HTMLElement
    expect(err).toBeTruthy()
    expect(err.textContent).toBe('Nope')

    wrapper.unmount()
  })
})
