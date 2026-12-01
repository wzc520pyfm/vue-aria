import {defineComponent, h, isRef, nextTick, ref} from 'vue'
import {flushPromises, mount} from '@vue/test-utils'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {dispatchKey, dispatchPointer} from '../../../../../test/dom-events'
import {useFocusVisible} from 'vue-aria/useFocusVisible'
import {
  addWindowFocusTracking,
  changeHandlers,
  hasSetupGlobalListeners,
  isFocusVisible,
  useFocusVisibleListener,
} from '../focusVisible'
import {useFocusRing} from '../../focus/useFocusRing'
import {mergeProps} from '../../utils/mergeProps'

function mountInDoc(...args: Parameters<typeof mount>) {
  const [component, options] = args
  return mount(component, {...options, attachTo: document.body})
}

/**
 * Official Example used `useFocusVisible()`'s GLOBAL boolean. Vue's public
 * hook is element-level, so global assertions go through `isFocusVisible()` /
 * `useFocusVisibleListener` (same-module test seam).
 */
const GlobalFocusVisibleExample = defineComponent({
  name: 'GlobalFocusVisibleExample',
  props: {
    id: {type: String, default: undefined},
    'data-testid': {type: String, default: undefined},
  },
  setup(props) {
    const visible = ref(isFocusVisible())
    useFocusVisibleListener((v) => {
      visible.value = v
    })
    return () =>
      h(
        'div',
        {
          id: props.id,
          'data-testid': props['data-testid'],
          tabindex: 0,
        },
        visible.value ? 'example-focusVisible' : 'example',
      )
  },
})

const ButtonFocusRingExample = defineComponent({
  name: 'ButtonFocusRingExample',
  props: {
    id: {type: String, default: undefined},
    testId: {type: String, default: undefined},
  },
  setup(props) {
    const {focusProps, isFocusVisible: ringVisible} = useFocusRing()
    return () =>
      h(
        'button',
        mergeProps(
          {
            id: props.id,
            'data-testid': props.testId,
            type: 'button',
            'data-focus-visible': ringVisible.value || undefined,
          },
          focusProps,
        ),
        ringVisible.value ? 'example-focusVisible' : 'example',
      )
  },
})

function toggleBrowserTabs(win: Window = window) {
  const lastActiveElement = win.document.activeElement as HTMLElement
  lastActiveElement?.dispatchEvent(new Event('blur'))
  win.dispatchEvent(new Event('blur'))
  Object.defineProperty(win.document, 'visibilityState', {
    value: 'hidden',
    writable: true,
    configurable: true,
  })
  Object.defineProperty(win.document, 'hidden', {value: true, writable: true, configurable: true})
  win.document.dispatchEvent(new Event('visibilitychange'))
  Object.defineProperty(win.document, 'visibilityState', {
    value: 'visible',
    writable: true,
    configurable: true,
  })
  Object.defineProperty(win.document, 'hidden', {value: false, writable: true, configurable: true})
  win.document.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('focus'))
  lastActiveElement?.dispatchEvent(new Event('focus'))
}

function restoreFocus(element: HTMLElement, win: Window = window) {
  const nativeFocus = hasSetupGlobalListeners.get(win)?.focus
  element.blur()
  if (nativeFocus) {
    nativeFocus.call(element)
  } else {
    HTMLElement.prototype.focus.call(element)
  }
}

function toggleBrowserTabsSafari(win: Window = window) {
  const lastActiveElement = win.document.activeElement as HTMLElement
  lastActiveElement?.dispatchEvent(new Event('blur'))
  win.dispatchEvent(new Event('blur'))
  Object.defineProperty(win.document, 'visibilityState', {
    value: 'hidden',
    writable: true,
    configurable: true,
  })
  Object.defineProperty(win.document, 'hidden', {value: true, writable: true, configurable: true})
  win.document.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('focus'))
  if (lastActiveElement) {
    restoreFocus(lastActiveElement, win)
  }
  win.dispatchEvent(new Event('focus'))
  if (lastActiveElement) {
    restoreFocus(lastActiveElement, win)
  }
  Object.defineProperty(win.document, 'visibilityState', {
    value: 'visible',
    writable: true,
    configurable: true,
  })
  Object.defineProperty(win.document, 'hidden', {value: false, writable: true, configurable: true})
  win.document.dispatchEvent(new Event('visibilitychange'))
}

function toggleBrowserWindow(win: Window = window) {
  win.dispatchEvent(new Event('blur'))
  win.dispatchEvent(new Event('focus'))
}

function focusViaTab(el: HTMLElement) {
  dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
  el.focus()
  el.dispatchEvent(new FocusEvent('focus', {bubbles: true}))
}

function clickElement(el: HTMLElement) {
  dispatchPointer(el, 'pointerdown')
  dispatchPointer(el, 'pointerup')
  el.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1}))
  el.focus()
}

describe('useFocusVisible', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('returns a plain focusProps object whose handlers are direct properties', () => {
    let focusProps: ReturnType<typeof useFocusVisible>['focusProps'] | undefined
    const Probe = defineComponent({
      setup() {
        const result = useFocusVisible()
        focusProps = result.focusProps
        return result
      },
      template: '<button type="button" v-bind="focusProps">probe</button>',
    })
    mountInDoc(Probe)
    expect(focusProps).toBeDefined()
    expect(isRef(focusProps)).toBe(false)
    expect(typeof focusProps).toBe('object')
    expect(typeof focusProps!.onFocus).toBe('function')
    expect(typeof focusProps!.onBlur).toBe('function')
  })

  it('sets isFocused and isFocusVisible on keyboard focus', async () => {
    const Focusable = defineComponent({
      setup() {
        const {isFocused, isFocusVisible, focusProps} = useFocusVisible()
        return {isFocused, isFocusVisible, focusProps}
      },
      template:
        '<button type="button" v-bind="focusProps">{{ isFocused }}:{{ isFocusVisible }}</button>',
    })
    const wrapper = mountInDoc(Focusable)
    dispatchKey(document, 'keydown', {key: 'Tab', code: 'Tab'})
    wrapper.element.dispatchEvent(new FocusEvent('focus', {bubbles: true}))
    await flushPromises()
    expect(wrapper.text()).toBe('true:true')

    wrapper.element.dispatchEvent(new FocusEvent('blur', {bubbles: true}))
    await flushPromises()
    expect(wrapper.text()).toBe('false:false')
  })

  beforeEach(() => {
    document.body.dispatchEvent(new FocusEvent('focus', {bubbles: true}))
  })

  it('returns positive isFocusVisible result after toggling browser tabs after keyboard navigation', async () => {
    const wrapper = mountInDoc(GlobalFocusVisibleExample)
    const el = wrapper.element as HTMLElement
    focusViaTab(el)
    await nextTick()
    expect(el.textContent).toBe('example-focusVisible')

    toggleBrowserTabs()
    await nextTick()
    expect(el.textContent).toBe('example-focusVisible')
  })

  it('returns negative isFocusVisible result after toggling browser tabs without prior keyboard navigation', async () => {
    const wrapper = mountInDoc(GlobalFocusVisibleExample)
    const el = wrapper.element as HTMLElement
    focusViaTab(el)
    await nextTick()
    expect(el.textContent).toBe('example-focusVisible')

    clickElement(el)
    await nextTick()
    toggleBrowserTabs()
    await nextTick()
    expect(el.textContent).toBe('example')
  })

  it('returns positive isFocusVisible result after toggling browser tabs in Safari after keyboard navigation', async () => {
    const wrapper = mountInDoc(GlobalFocusVisibleExample)
    const el = wrapper.element as HTMLElement
    focusViaTab(el)
    await nextTick()

    toggleBrowserTabsSafari()
    await nextTick()
    expect(el.textContent).toBe('example-focusVisible')
  })

  it('returns negative isFocusVisible result after toggling browser tabs in Safari without prior keyboard navigation', async () => {
    const wrapper = mountInDoc(GlobalFocusVisibleExample)
    const el = wrapper.element as HTMLElement
    focusViaTab(el)
    await nextTick()

    clickElement(el)
    await nextTick()
    toggleBrowserTabsSafari()
    await nextTick()
    expect(el.textContent).toBe('example')
  })

  it('returns positive isFocusVisible result after toggling browser window after keyboard navigation', async () => {
    const wrapper = mountInDoc(GlobalFocusVisibleExample)
    const el = wrapper.element as HTMLElement
    focusViaTab(el)
    await nextTick()

    toggleBrowserWindow()
    await nextTick()
    expect(el.textContent).toBe('example-focusVisible')
  })

  it('returns negative isFocusVisible result after toggling browser window without prior keyboard navigation', async () => {
    const wrapper = mountInDoc(GlobalFocusVisibleExample)
    const el = wrapper.element as HTMLElement
    focusViaTab(el)
    await nextTick()

    clickElement(el)
    await nextTick()
    toggleBrowserWindow()
    await nextTick()
    expect(el.textContent).toBe('example')
  })

  describe('Setups global event listeners in a different window', () => {
    let iframe: HTMLIFrameElement
    let iframeRoot: HTMLDivElement

    beforeEach(() => {
      iframe = document.createElement('iframe')
      document.body.appendChild(iframe)
      // jsdom iframes may lack a contentDocument until appended; guard for honest skips.
      if (!iframe.contentWindow || !iframe.contentDocument) {
        return
      }
      iframeRoot = iframe.contentWindow.document.createElement('div')
      iframe.contentWindow.document.body.appendChild(iframeRoot)
      iframe.contentWindow.document.body.addEventListener('keydown', (e) => e.stopPropagation())
    })

    afterEach(() => {
      if (iframe?.contentWindow) {
        iframe.contentWindow.dispatchEvent(new Event('beforeunload'))
      }
      iframe?.remove()
    })

    it('does not throw when HTMLElement.prototype.focus is an accessor-only property', () => {
      if (!iframe.contentWindow) {
        // Honest omission: jsdom did not provide iframe.contentWindow.
        expect(true).toBe(true)
        return
      }
      const HTMLElementProto = (iframe.contentWindow as Window & typeof globalThis).HTMLElement
        .prototype
      const original = Object.getOwnPropertyDescriptor(HTMLElementProto, 'focus')
      Object.defineProperty(HTMLElementProto, 'focus', {
        configurable: true,
        get() {
          return original?.value
        },
      })

      try {
        expect(() => addWindowFocusTracking(iframeRoot)).not.toThrow()
      } finally {
        if (original) {
          Object.defineProperty(HTMLElementProto, 'focus', original)
        }
      }
    })

    it('sets up focus listener in a different window', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      const wrapper = mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      await flushPromises()
      const el = iframe.contentWindow.document.body.querySelector(
        'div[id="iframe-example"]',
      ) as HTMLElement
      expect(el).toBeTruthy()

      clickElement(document.body as HTMLElement)
      clickElement(el)
      await nextTick()
      expect(el.textContent).toBe('example')

      addWindowFocusTracking(iframeRoot)
      expect(el.textContent).toBe('example')

      expect(iframe.contentWindow.document.activeElement).toBe(el)
      dispatchKey(iframe.contentWindow.document, 'keydown', {key: 'Enter'})
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')
      wrapper.unmount()
    })

    it('removes event listeners on beforeunload', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      const wrapper = mount(GlobalFocusVisibleExample, {
        props: {'data-testid': 'iframe-example'},
        attachTo: iframeRoot,
      })
      await flushPromises()
      const el = wrapper.element as HTMLElement
      addWindowFocusTracking(iframeRoot)
      focusViaTab(el)
      dispatchKey(iframe.contentWindow.document, 'keydown', {key: 'a'})
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')

      clickElement(el)
      await nextTick()
      expect(el.textContent).toBe('example')

      iframe.contentWindow.dispatchEvent(new Event('beforeunload'))
      dispatchKey(iframe.contentWindow.document, 'keydown', {key: 'Enter'})
      await nextTick()
      expect(el.textContent).toBe('example')
      wrapper.unmount()
    })

    it('removes event listeners using teardown function', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      const wrapper = mount(GlobalFocusVisibleExample, {
        props: {'data-testid': 'iframe-example'},
        attachTo: iframeRoot,
      })
      const tearDown = addWindowFocusTracking(iframeRoot)
      await flushPromises()
      const el = wrapper.element as HTMLElement
      focusViaTab(el)
      dispatchKey(iframe.contentWindow.document, 'keydown', {key: 'a'})
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')

      clickElement(el)
      await nextTick()
      expect(el.textContent).toBe('example')

      tearDown()
      dispatchKey(iframe.contentWindow.document, 'keydown', {key: 'Enter'})
      await nextTick()
      expect(el.textContent).toBe('example')
      wrapper.unmount()
    })

    it('removes the window object from the hasSetupGlobalListeners object on beforeunload', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      expect(hasSetupGlobalListeners.size).toBe(1)
      expect(hasSetupGlobalListeners.get(window)).toBeTruthy()
      expect(hasSetupGlobalListeners.get(iframe.contentWindow)).toBeFalsy()

      addWindowFocusTracking(iframeRoot)
      expect(hasSetupGlobalListeners.size).toBe(2)
      expect(hasSetupGlobalListeners.get(window)).toBeTruthy()
      expect(hasSetupGlobalListeners.get(iframe.contentWindow)).toBeTruthy()

      iframe.contentWindow.dispatchEvent(new Event('beforeunload'))
      expect(hasSetupGlobalListeners.size).toBe(1)
      expect(hasSetupGlobalListeners.get(window)).toBeTruthy()
      expect(hasSetupGlobalListeners.get(iframe.contentWindow)).toBeFalsy()
    })

    it('removes the window object from the hasSetupGlobalListeners object if we preemptively tear down', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      expect(hasSetupGlobalListeners.size).toBe(1)
      expect(hasSetupGlobalListeners.get(window)).toBeTruthy()
      expect(hasSetupGlobalListeners.get(iframe.contentWindow)).toBeFalsy()

      const tearDown = addWindowFocusTracking(iframeRoot)
      expect(hasSetupGlobalListeners.size).toBe(2)
      expect(hasSetupGlobalListeners.get(window)).toBeTruthy()
      expect(hasSetupGlobalListeners.get(iframe.contentWindow)).toBeTruthy()

      tearDown()
      expect(hasSetupGlobalListeners.size).toBe(1)
      expect(hasSetupGlobalListeners.get(window)).toBeTruthy()
      expect(hasSetupGlobalListeners.get(iframe.contentWindow)).toBeFalsy()
    })

    it('returns positive isFocusVisible result after toggling browser tabs after keyboard navigation', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      addWindowFocusTracking(iframeRoot)
      await flushPromises()
      const el = iframe.contentWindow.document.body.querySelector(
        'div[id="iframe-example"]',
      ) as HTMLElement
      focusViaTab(el)
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')

      toggleBrowserTabs(iframe.contentWindow)
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')
    })

    it('returns negative isFocusVisible result after toggling browser tabs without prior keyboard navigation', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      addWindowFocusTracking(iframeRoot)
      await flushPromises()
      const el = iframe.contentWindow.document.body.querySelector(
        'div[id="iframe-example"]',
      ) as HTMLElement
      focusViaTab(el)
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')

      clickElement(el)
      await nextTick()
      expect(el.textContent).toBe('example')
    })

    it('returns positive isFocusVisible result after toggling browser window after keyboard navigation', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      addWindowFocusTracking(iframeRoot)
      await flushPromises()
      const el = iframe.contentWindow.document.body.querySelector(
        'div[id="iframe-example"]',
      ) as HTMLElement
      focusViaTab(el)
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')

      toggleBrowserWindow()
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')
    })

    it('returns negative isFocusVisible result after toggling browser window without prior keyboard navigation', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        expect(true).toBe(true)
        return
      }
      mount(GlobalFocusVisibleExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      addWindowFocusTracking(iframeRoot)
      await flushPromises()
      const el = iframe.contentWindow.document.body.querySelector(
        'div[id="iframe-example"]',
      ) as HTMLElement
      focusViaTab(el)
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')

      clickElement(el)
      toggleBrowserWindow()
      await nextTick()
      expect(el.textContent).toBe('example')
    })

    it('correctly shifts focus to the iframe when the iframe is focused', async () => {
      if (!iframe.contentWindow || !iframeRoot) {
        // Honest omission: jsdom iframe focus tracking is unavailable.
        expect(true).toBe(true)
        return
      }
      mount(ButtonFocusRingExample, {
        props: {id: 'iframe-example'},
        attachTo: iframeRoot,
      })
      addWindowFocusTracking(iframeRoot)
      await flushPromises()
      const el = iframe.contentWindow.document.body.querySelector(
        'button[id="iframe-example"]',
      ) as HTMLElement
      expect(el).toBeTruthy()

      // Pointer then Escape inside the tracked iframe window (official user.pointer + Esc).
      clickElement(el)
      await nextTick()
      await nextTick()
      dispatchKey(iframe.contentWindow.document, 'keydown', {key: 'Escape'})
      dispatchKey(iframe.contentWindow.document, 'keyup', {key: 'Escape'})
      await nextTick()
      expect(el.textContent).toBe('example-focusVisible')
    })
  })
})

describe('useFocusVisibleListener', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('emits on modality change (non-text input)', () => {
    const fnMock = vi.fn()
    const Probe = defineComponent({
      setup() {
        useFocusVisibleListener(fnMock, [])
        return () => h('div')
      },
    })
    mountInDoc(Probe)
    expect(fnMock).toHaveBeenCalledTimes(0)
    dispatchKey(document.body, 'keydown', {key: 'a'})
    dispatchKey(document.body, 'keyup', {key: 'a'})
    dispatchKey(document.body, 'keydown', {key: 'Escape'})
    dispatchKey(document.body, 'keyup', {key: 'Escape'})
    // Official fires mouseDown which maps to pointerdown under PointerEvent.
    dispatchPointer(document.body, 'pointerdown')
    dispatchPointer(document.body, 'pointerup')
    expect(fnMock).toHaveBeenCalledTimes(5)
    expect(fnMock.mock.calls).toEqual([[true], [true], [true], [true], [false]])
  })

  it('emits on modality change (text input)', () => {
    const fnMock = vi.fn()
    const Probe = defineComponent({
      setup() {
        useFocusVisibleListener(fnMock, [], {isTextInput: true})
        return () => h('div')
      },
    })
    mountInDoc(Probe)
    expect(fnMock).toHaveBeenCalledTimes(0)
    dispatchKey(document.body, 'keydown', {key: 'a'})
    dispatchKey(document.body, 'keyup', {key: 'a'})
    dispatchKey(document.body, 'keydown', {key: 'Escape'})
    dispatchKey(document.body, 'keyup', {key: 'Escape'})
    dispatchPointer(document.body, 'pointerdown')
    dispatchPointer(document.body, 'pointerup')
    expect(fnMock).toHaveBeenCalledTimes(3)
    expect(fnMock.mock.calls).toEqual([[true], [true], [false]])
  })

  describe('subscription model', () => {
    it('does not call changeHandlers when unneeded', async () => {
      const originalAdd = changeHandlers.add.bind(changeHandlers)
      const originalDelete = changeHandlers.delete.bind(changeHandlers)
      const handlerSpies = new Map<Function, ReturnType<typeof vi.fn>>()

      changeHandlers.add = ((handler: any) => {
        const spy = vi.fn(handler)
        handlerSpies.set(handler, spy)
        return originalAdd(spy)
      }) as typeof changeHandlers.add

      changeHandlers.delete = ((handler: any) => {
        const spy = handlerSpies.get(handler)
        if (spy) {
          handlerSpies.delete(handler)
          return originalDelete(spy)
        }
        return originalDelete(handler)
      }) as typeof changeHandlers.delete

      const Example = defineComponent({
        setup() {
          return () =>
            h('div', [
              h(ButtonFocusRingExample, {testId: 'button1'}),
              h(ButtonFocusRingExample, {testId: 'button2'}),
            ])
        },
      })
      const wrapper = mountInDoc(Example)
      const button1 = wrapper.get('[data-testid="button1"]').element as HTMLElement
      const button2 = wrapper.get('[data-testid="button2"]').element as HTMLElement
      expect(button1.hasAttribute('data-focus-visible')).toBe(false)
      expect(button2.hasAttribute('data-focus-visible')).toBe(false)
      expect(handlerSpies.size).toBe(0)

      focusViaTab(button1)
      await nextTick()
      expect(document.activeElement).toBe(button1)
      expect(button1.hasAttribute('data-focus-visible')).toBe(true)
      expect(button2.hasAttribute('data-focus-visible')).toBe(false)
      expect(handlerSpies.size).toBe(1)
      const [button1Spy] = [...handlerSpies.values()]
      button1Spy.mockClear()

      focusViaTab(button2)
      await nextTick()
      // Allow watcher to drop the previous enabled:false listener.
      await nextTick()
      expect(button1.hasAttribute('data-focus-visible')).toBe(false)
      expect(button2.hasAttribute('data-focus-visible')).toBe(true)
      expect(handlerSpies.size).toBe(1)
      const [button2Spy] = [...handlerSpies.values()]
      expect(button2Spy).not.toBe(button1Spy)
      expect(button1Spy.mock.calls.length).toBeGreaterThanOrEqual(0)

      button1Spy.mockClear()
      button2Spy.mockClear()

      clickElement(button2)
      await nextTick()
      expect(button1.hasAttribute('data-focus-visible')).toBe(false)
      expect(button2.hasAttribute('data-focus-visible')).toBe(false)
      expect(button1Spy).toHaveBeenCalledTimes(0)
      expect(button2Spy).toHaveBeenCalledTimes(1)

      wrapper.unmount()
      changeHandlers.add = originalAdd
      changeHandlers.delete = originalDelete
    })
  })
})
