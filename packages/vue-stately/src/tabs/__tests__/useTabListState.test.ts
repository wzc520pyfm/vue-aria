import {defineComponent, h, nextTick, ref} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi} from 'vitest'
import {ListCollection} from 'vue-stately/ListCollection'
import {useTabListState} from 'vue-stately/useTabListState'
import type {CollectionNode, Key} from 'vue-stately/useListState'

function nodes(keys: Key[], disabled: Key[] = []): CollectionNode<any>[] {
  return keys.map((key, index) => ({
    key,
    parentKey: null,
    type: 'item' as const,
    value: {key},
    props: {isDisabled: disabled.includes(key)},
    index,
    level: 0,
    hasChildNodes: false,
    textValue: String(key),
  }))
}

function mountState(options: Record<string, any>) {
  let api: ReturnType<typeof useTabListState> | null = null
  const Comp = defineComponent({
    setup() {
      api = useTabListState({
        collection: options.collection,
        nodes: options.nodes,
        selectedKey: options.selectedKey,
        defaultSelectedKey: options.defaultSelectedKey,
        disabledKeys: options.disabledKeys,
        isDisabled: options.isDisabled,
        onSelectionChange: options.onSelectionChange,
      })
      return () => h('div')
    },
  })
  mount(Comp)
  return api!
}

describe('useTabListState', () => {
  it('defaults to the first available tab', () => {
    const collection = new ListCollection(nodes(['a', 'b', 'c']))
    const state = mountState({collection})
    expect(state.selectedKey).toBe('a')
  })

  it('skips disabled keys for the default selection and falls back to first when all disabled', () => {
    const collection = new ListCollection(nodes(['a', 'b', 'c'], ['a', 'b']))
    const state = mountState({
      collection,
      disabledKeys: () => new Set(['a', 'b']),
    })
    expect(state.selectedKey).toBe('c')

    const allDisabled = new ListCollection(nodes(['a', 'b'], ['a', 'b']))
    const state2 = mountState({
      collection: allDisabled,
      disabledKeys: () => new Set(['a', 'b']),
    })
    expect(state2.selectedKey).toBe('a')
  })

  it('notifies onSelectionChange for the same key (duplicate events)', () => {
    const onSelectionChange = vi.fn()
    const collection = new ListCollection(nodes(['a', 'b']))
    const state = mountState({
      collection,
      defaultSelectedKey: 'a',
      onSelectionChange,
    })
    state.setSelectedKey('a')
    // useControlledState does not fire for same key; selection manager path does.
    state.selectionManager.replaceSelection('a')
    expect(onSelectionChange).toHaveBeenCalled()
  })

  it('does not overwrite a controlled rejected value', async () => {
    const selectedKey = ref<Key | null>('a')
    const collection = new ListCollection(nodes(['a', 'b']))
    const Comp = defineComponent({
      setup() {
        const state = useTabListState({
          collection,
          selectedKey: () => selectedKey.value,
          onSelectionChange: () => {
            /* parent rejects */
          },
        })
        return {state}
      },
      render() {
        return h('div')
      },
    })
    const w = mount(Comp)
    const state = (w.vm as any).state
    state.setSelectedKey('b')
    await nextTick()
    expect(state.selectedKey).toBe('a')
  })

  it('exposes isDisabled from props', () => {
    const collection = new ListCollection(nodes(['a']))
    const state = mountState({collection, isDisabled: () => true})
    expect(state.isDisabled).toBe(true)
  })

  it('keeps controlled selectedKey live through getter props (no spread snapshot)', async () => {
    const selectedKey = ref<Key | null>('a')
    const collection = new ListCollection(nodes(['a', 'b']))
    const Comp = defineComponent({
      setup() {
        const state = useTabListState({
          collection,
          get selectedKey() {
            return selectedKey.value
          },
        })
        return {state}
      },
      render() {
        return h('div')
      },
    })
    const w = mount(Comp)
    const state = (w.vm as any).state
    expect(state.selectedKey).toBe('a')
    selectedKey.value = 'b'
    await nextTick()
    expect(state.selectedKey).toBe('b')
  })
})
