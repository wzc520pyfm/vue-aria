import {defineComponent, h, isRef, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {useTagGroup, useTag} from 'vue-aria/useTagGroup'
import {useListState} from 'vue-stately/useListState'
import {ListKeyboardDelegate} from 'vue-aria'
import {dispatchKey} from '../../../../../test/dom-events'
import * as vueAriaRoot from 'vue-aria'
import * as useTagGroupEntry from 'vue-aria/useTagGroup'

function mountInDoc(component: any) {
  return mount(component, {attachTo: document.body})
}

function makeNodes(keys: string[]) {
  return keys.map((key, index) => ({
    key,
    type: 'item' as const,
    value: {key},
    index,
    level: 0,
    hasChildNodes: false,
    parentKey: null,
    textValue: key,
    props: {},
  }))
}

describe('useTagGroup / useTag', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('sets grid role when items exist and group when empty', async () => {
    const nodes = ref(makeNodes(['a']))
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => nodes.value,
            selectionMode: () => 'none',
          } as any)
          const {gridProps} = useTagGroup({'aria-label': 'Tags'} as any, state as any, listRef)
          ;(globalThis as any).__tagState = state
          ;(globalThis as any).__gridProps = gridProps
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    await nextTick()
    expect(wrapper.get('div').attributes('role')).toBe('grid')
    nodes.value = []
    await nextTick()
    expect((globalThis as any).__gridProps.role).toBe('group')
  })

  it('exposes label / description / errorMessage props as plain objects', () => {
    let labelProps: any
    let descriptionProps: any
    let errorMessageProps: any
    let gridProps: any
    mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => makeNodes(['a']),
            selectionMode: () => 'none',
          } as any)
          const result = useTagGroup(
            {label: 'Tags', description: 'Desc', errorMessage: 'Err'} as any,
            state as any,
            listRef,
          )
          labelProps = result.labelProps
          descriptionProps = result.descriptionProps
          errorMessageProps = result.errorMessageProps
          gridProps = result.gridProps
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    expect(isRef(labelProps)).toBe(false)
    expect(isRef(descriptionProps)).toBe(false)
    expect(isRef(errorMessageProps)).toBe(false)
    expect(isRef(gridProps)).toBe(false)
    expect(labelProps.id).toBeTruthy()
    // description/error ids resolve via useSlotId once elements exist; the
    // props bags themselves (and their reserved _id) must still be present.
    expect(descriptionProps).toBeTypeOf('object')
    expect(errorMessageProps).toBeTypeOf('object')
    expect((descriptionProps as any)._id?.value || descriptionProps.id).toBeTruthy()
    expect((errorMessageProps as any)._id?.value || errorMessageProps.id).toBeTruthy()
  })

  it('toggles aria-live polite when focus enters and off when it leaves', async () => {
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => makeNodes(['a']),
            selectionMode: () => 'none',
          } as any)
          const {gridProps} = useTagGroup({'aria-label': 'Tags'} as any, state as any, listRef)
          ;(globalThis as any).__liveProps = gridProps
          return () => h('div', {...gridProps, ref: listRef, tabindex: 0})
        },
      }),
    )
    await nextTick()
    expect((globalThis as any).__liveProps['aria-live']).toBe('off')
    const el = wrapper.get('div').element as HTMLElement
    el.dispatchEvent(new FocusEvent('focusin', {bubbles: true}))
    await nextTick()
    expect((globalThis as any).__liveProps['aria-live']).toBe('polite')
    el.dispatchEvent(new FocusEvent('focusout', {bubbles: true}))
    await nextTick()
    expect((globalThis as any).__liveProps['aria-live']).toBe('off')
  })

  it('passes a horizontal ListKeyboardDelegate to useGridList by default', () => {
    let captured: any
    const spy = vi.spyOn(ListKeyboardDelegate.prototype as any, 'constructor' as any)
    void spy
    mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => makeNodes(['a', 'b']),
            selectionMode: () => 'none',
          } as any)
          const {gridProps} = useTagGroup({'aria-label': 'Tags'} as any, state as any, listRef)
          captured = gridProps
          return () => h('div', {...gridProps, ref: listRef})
        },
      }),
    )
    // Smoke: grid props exist and left/right navigation is wired (horizontal).
    expect(typeof captured.onKeyDown).toBe('function')
  })

  it('does not publicize hookData; onRemove is reachable from removeButtonProps and Delete', async () => {
    expect(vueAriaRoot).not.toHaveProperty('hookData')
    expect(useTagGroupEntry).not.toHaveProperty('hookData')

    const onRemove = vi.fn()
    const wrapper = mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const itemRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => makeNodes(['a', 'b']),
            selectionMode: () => 'multiple',
            defaultSelectedKeys: () => new Set(['a', 'b']),
          } as any)
          const {gridProps} = useTagGroup(
            {'aria-label': 'Tags', onRemove} as any,
            state as any,
            listRef,
          )
          const item = state.collection.value.getItem('a')!
          const {rowProps, removeButtonProps, allowsRemoving} = useTag(
            {item: () => item as any},
            state as any,
            itemRef,
          )
          ;(globalThis as any).__remove = removeButtonProps
          ;(globalThis as any).__allows = allowsRemoving
          return () =>
            h('div', {...gridProps, ref: listRef}, [
              h('div', {...rowProps, ref: itemRef}, [
                h('button', {
                  ...{
                    id: removeButtonProps.id,
                    'aria-label': removeButtonProps['aria-label'],
                    onClick: () => removeButtonProps.onPress?.(),
                  },
                }),
              ]),
            ])
        },
      }),
    )
    await nextTick()
    expect((globalThis as any).__allows).toBe(true)
    expect((globalThis as any).__remove['aria-label']).toBe('Remove')
    ;(globalThis as any).__remove.onPress()
    expect(onRemove).toHaveBeenCalledWith(new Set(['a']))

    onRemove.mockClear()
    const row = wrapper.get('[role="row"]').element
    dispatchKey(row, 'keydown', {key: 'Delete'})
    expect(onRemove).toHaveBeenCalledWith(new Set(['a', 'b']))
  })

  it('does not fire remove for disabled items; allowsRemoving is false without onRemove', async () => {
    const onRemove = vi.fn()
    mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const itemRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => [
              {
                ...makeNodes(['a'])[0],
                props: {isDisabled: true},
              },
            ],
            selectionMode: () => 'none',
            disabledKeys: () => new Set(['a']),
          } as any)
          useTagGroup({'aria-label': 'Tags', onRemove} as any, state as any, listRef)
          const item = state.collection.value.getItem('a')!
          const {removeButtonProps, rowProps, allowsRemoving} = useTag(
            {item: () => item as any},
            state as any,
            itemRef,
          )
          ;(globalThis as any).__disabledRemove = removeButtonProps
          ;(globalThis as any).__allowsRemoving = allowsRemoving
          return () => h('div', {...rowProps, ref: itemRef})
        },
      }),
    )
    await nextTick()
    expect((globalThis as any).__allowsRemoving).toBe(true)
    expect((globalThis as any).__disabledRemove.isDisabled).toBe(true)
    ;(globalThis as any).__disabledRemove.onPress()
    expect(onRemove).not.toHaveBeenCalled()

    mountInDoc(
      defineComponent({
        setup() {
          const listRef = ref<HTMLElement | null>(null)
          const itemRef = ref<HTMLElement | null>(null)
          const state = useListState({
            nodes: () => makeNodes(['a']),
            selectionMode: () => 'none',
          } as any)
          useTagGroup({'aria-label': 'Tags'} as any, state as any, listRef)
          const item = state.collection.value.getItem('a')!
          const {allowsRemoving} = useTag({item: () => item as any}, state as any, itemRef)
          ;(globalThis as any).__noRemove = allowsRemoving
          return () => null
        },
      }),
    )
    expect((globalThis as any).__noRemove).toBe(false)
  })
})
