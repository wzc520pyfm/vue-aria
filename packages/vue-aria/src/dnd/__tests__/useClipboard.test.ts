/*
 * Port of official `packages/react-aria/test/dnd/useClipboard.test.js`
 * (adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 * Vue `it()` titles match the official pin in the exact same order (16 cases).
 */

import {defineComponent, h, nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {useClipboard, type ClipboardProps} from '../useClipboard'
import {ClipboardEvent, DataTransfer, DataTransferItem} from './mocks'

const mounted: Array<{unmount: () => void}> = []

afterEach(() => {
  while (mounted.length) {
    try {
      mounted.pop()!.unmount()
    } catch {
      // already unmounted
    }
  }
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function Copyable(props: ClipboardProps = {}) {
  return defineComponent({
    name: 'Copyable',
    setup() {
      let {clipboardProps} = useClipboard({
        getItems: () => [
          {
            'text/plain': 'hello world',
          },
        ],
        ...props,
      })

      return () =>
        h(
          'div',
          {
            tabindex: 0,
            role: 'button',
            onFocus: clipboardProps.onFocus,
            onBlur: clipboardProps.onBlur,
          },
          'Copy',
        )
    },
  })
}

function renderCopyable(props: ClipboardProps = {}) {
  let wrapper = mount(Copyable(props), {attachTo: document.body})
  mounted.push(wrapper)
  return wrapper
}

function getButton() {
  return document.querySelector('[role="button"]') as HTMLElement
}

function fireClipboard(el: Element, type: string, clipboardData: DataTransfer) {
  let event = new ClipboardEvent(type, {clipboardData})
  return el.dispatchEvent(event)
}

async function focusButton(button: HTMLElement) {
  button.focus()
  button.dispatchEvent(new FocusEvent('focus', {bubbles: false}))
  await nextTick()
  expect(document.activeElement).toBe(button)
}

describe('useClipboard', () => {
  it('should copy items to the clipboard', async () => {
    let onCopy = vi.fn()
    renderCopyable({onCopy})
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecopy', clipboardData)
    expect(allowDefault).toBe(false)

    fireClipboard(button, 'copy', clipboardData)
    expect([...clipboardData.items]).toEqual([new DataTransferItem('text/plain', 'hello world')])

    expect(onCopy).toHaveBeenCalledTimes(1)
  })

  it('should only enable copying when focused', () => {
    let onCopy = vi.fn()
    renderCopyable({onCopy})
    let button = getButton()

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecopy', clipboardData)
    expect(allowDefault).toBe(true)

    fireClipboard(button, 'copy', clipboardData)
    expect([...clipboardData.items].length).toBe(0)
    expect(onCopy).not.toHaveBeenCalled()
  })

  it('should not enable copying when there is no getItems option', async () => {
    let onCopy = vi.fn()
    renderCopyable({getItems: undefined, onCopy})
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecopy', clipboardData)
    expect(allowDefault).toBe(true)

    fireClipboard(button, 'copy', clipboardData)
    expect([...clipboardData.items].length).toBe(0)
    expect(onCopy).not.toHaveBeenCalled()
  })

  it('should cut items to the clipboard', async () => {
    let onCut = vi.fn()
    renderCopyable({onCut})
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecut', clipboardData)
    expect(allowDefault).toBe(false)

    fireClipboard(button, 'cut', clipboardData)
    expect([...clipboardData.items]).toEqual([new DataTransferItem('text/plain', 'hello world')])

    expect(onCut).toHaveBeenCalledTimes(1)
  })

  it('should only enable cutting when focused', () => {
    let onCut = vi.fn()
    renderCopyable({onCut})
    let button = getButton()

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecut', clipboardData)
    expect(allowDefault).toBe(true)

    fireClipboard(button, 'cut', clipboardData)
    expect([...clipboardData.items].length).toBe(0)
    expect(onCut).not.toHaveBeenCalled()
  })

  it('should not enable cutting when there is no getItems option', async () => {
    let onCut = vi.fn()
    renderCopyable({getItems: undefined, onCut})
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecut', clipboardData)
    expect(allowDefault).toBe(true)

    fireClipboard(button, 'cut', clipboardData)
    expect([...clipboardData.items].length).toBe(0)
    expect(onCut).not.toHaveBeenCalled()
  })

  it('should not enable cutting when there is no onCut option', async () => {
    renderCopyable()
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforecut', clipboardData)
    expect(allowDefault).toBe(true)

    fireClipboard(button, 'cut', clipboardData)
    expect([...clipboardData.items].length).toBe(0)
  })

  it('should paste items from the clipboard', async () => {
    let onPaste = vi.fn()
    renderCopyable({onPaste})
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    clipboardData.items.add('hello world', 'text/plain')

    let allowDefault = fireClipboard(button, 'beforepaste', clipboardData)
    expect(allowDefault).toBe(false)

    fireClipboard(button, 'paste', clipboardData)

    expect(onPaste).toHaveBeenCalledTimes(1)
    expect(onPaste).toHaveBeenCalledWith([
      {
        kind: 'text',
        types: new Set(['text/plain']),
        getText: expect.any(Function),
      },
    ])

    expect(await onPaste.mock.calls[0][0][0].getText('text/plain')).toBe('hello world')
  })

  it('should only enable pasting when focused', () => {
    let onPaste = vi.fn()
    renderCopyable({onPaste})
    let button = getButton()

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforepaste', clipboardData)
    expect(allowDefault).toBe(true)

    fireClipboard(button, 'paste', clipboardData)
    expect(onPaste).not.toHaveBeenCalled()
  })

  it('should not enable pasting when there is no onPaste option', async () => {
    renderCopyable()
    let button = getButton()

    await focusButton(button)

    let clipboardData = new DataTransfer()
    let allowDefault = fireClipboard(button, 'beforepaste', clipboardData)
    expect(allowDefault).toBe(true)
  })

  describe('data', () => {
    it('should work with custom data types', async () => {
      let getItems = () => [
        {
          test: 'test data',
        },
      ]

      let onPaste = vi.fn()
      renderCopyable({getItems, onPaste})
      let button = getButton()

      await focusButton(button)

      let clipboardData = new DataTransfer()
      fireClipboard(button, 'copy', clipboardData)
      expect([...clipboardData.items]).toEqual([new DataTransferItem('test', 'test data')])

      fireClipboard(button, 'paste', clipboardData)
      expect(onPaste).toHaveBeenCalledTimes(1)
      expect(onPaste).toHaveBeenCalledWith([
        {
          kind: 'text',
          types: new Set(['test']),
          getText: expect.any(Function),
        },
      ])

      expect(await onPaste.mock.calls[0][0][0].getText('test')).toBe('test data')
    })

    it('should work with multiple items of the same custom type', async () => {
      let getItems = () => [
        {
          test: 'item 1',
        },
        {
          test: 'item 2',
        },
      ]

      let onPaste = vi.fn()
      renderCopyable({getItems, onPaste})
      let button = getButton()

      await focusButton(button)

      let clipboardData = new DataTransfer()
      fireClipboard(button, 'copy', clipboardData)
      expect([...clipboardData.items]).toEqual([
        new DataTransferItem('test', 'item 1'),
        new DataTransferItem(
          'application/vnd.react-aria.items+json',
          JSON.stringify([{test: 'item 1'}, {test: 'item 2'}]),
        ),
      ])

      fireClipboard(button, 'paste', clipboardData)
      expect(onPaste).toHaveBeenCalledTimes(1)
      expect(onPaste).toHaveBeenCalledWith([
        {
          kind: 'text',
          types: new Set(['test']),
          getText: expect.any(Function),
        },
        {
          kind: 'text',
          types: new Set(['test']),
          getText: expect.any(Function),
        },
      ])

      expect(await onPaste.mock.calls[0][0][0].getText('test')).toBe('item 1')
      expect(await onPaste.mock.calls[0][0][1].getText('test')).toBe('item 2')
    })

    it('should work with items of multiple types', async () => {
      let getItems = () => [
        {
          test: 'test data',
          'text/plain': 'test data',
        },
      ]

      let onPaste = vi.fn()
      renderCopyable({getItems, onPaste})
      let button = getButton()

      await focusButton(button)

      let clipboardData = new DataTransfer()
      fireClipboard(button, 'copy', clipboardData)
      expect([...clipboardData.items]).toEqual([
        new DataTransferItem('test', 'test data'),
        new DataTransferItem('text/plain', 'test data'),
        new DataTransferItem(
          'application/vnd.react-aria.items+json',
          JSON.stringify([{test: 'test data', 'text/plain': 'test data'}]),
        ),
      ])

      fireClipboard(button, 'paste', clipboardData)
      expect(onPaste).toHaveBeenCalledTimes(1)
      expect(onPaste).toHaveBeenCalledWith([
        {
          kind: 'text',
          types: new Set(['test', 'text/plain']),
          getText: expect.any(Function),
        },
      ])

      expect(await onPaste.mock.calls[0][0][0].getText('test')).toBe('test data')
      expect(await onPaste.mock.calls[0][0][0].getText('text/plain')).toBe('test data')
    })

    it('should work with multiple items of multiple types', async () => {
      let getItems = () => [
        {
          test: 'item 1',
          'text/plain': 'item 1',
        },
        {
          test: 'item 2',
          'text/plain': 'item 2',
        },
      ]

      let onPaste = vi.fn()
      renderCopyable({getItems, onPaste})
      let button = getButton()

      await focusButton(button)

      let clipboardData = new DataTransfer()
      fireClipboard(button, 'copy', clipboardData)
      expect([...clipboardData.items]).toEqual([
        new DataTransferItem('test', 'item 1'),
        new DataTransferItem('text/plain', 'item 1\nitem 2'),
        new DataTransferItem(
          'application/vnd.react-aria.items+json',
          JSON.stringify([
            {test: 'item 1', 'text/plain': 'item 1'},
            {test: 'item 2', 'text/plain': 'item 2'},
          ]),
        ),
      ])

      fireClipboard(button, 'paste', clipboardData)
      expect(onPaste).toHaveBeenCalledTimes(1)
      expect(onPaste).toHaveBeenCalledWith([
        {
          kind: 'text',
          types: new Set(['test', 'text/plain']),
          getText: expect.any(Function),
        },
        {
          kind: 'text',
          types: new Set(['test', 'text/plain']),
          getText: expect.any(Function),
        },
      ])

      expect(await onPaste.mock.calls[0][0][0].getText('test')).toBe('item 1')
      expect(await onPaste.mock.calls[0][0][0].getText('text/plain')).toBe('item 1')
      expect(await onPaste.mock.calls[0][0][1].getText('test')).toBe('item 2')
      expect(await onPaste.mock.calls[0][0][1].getText('text/plain')).toBe('item 2')
    })

    it('should show the action type of the clipboard event if cutting', async () => {
      let getItems = (details: {action: 'cut' | 'copy'}) => [
        {
          [details.action]: 'test data',
        },
      ]

      let onCut = vi.fn()
      renderCopyable({getItems, onCut})
      let button = getButton()

      await focusButton(button)

      let clipboardData = new DataTransfer()
      fireClipboard(button, 'cut', clipboardData)
      expect([...clipboardData.items]).toEqual([new DataTransferItem('cut', 'test data')])
      expect(onCut).toHaveBeenCalledTimes(1)
    })

    it('should show the action type of the clipboard event if copying', async () => {
      let getItems = (details: {action: 'cut' | 'copy'}) => [
        {
          [details.action]: 'test data',
        },
      ]

      let onCopy = vi.fn()
      renderCopyable({getItems, onCopy})
      let button = getButton()

      await focusButton(button)

      let clipboardData = new DataTransfer()
      fireClipboard(button, 'copy', clipboardData)
      expect([...clipboardData.items]).toEqual([new DataTransferItem('copy', 'test data')])
      expect(onCopy).toHaveBeenCalledTimes(1)
    })
  })
})
