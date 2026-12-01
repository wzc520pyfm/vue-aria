/*
 * Behavior tests for vue-stately `useListData`, ported from
 * `packages/react-stately/test/data/useListData.test.js` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc.
 */
// @ts-nocheck
import {useListData} from 'vue-stately/useListData'
import {defineComponent, nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import {describe, expect, it, vi, beforeAll, beforeEach, afterEach} from 'vitest'

function renderHook<T>(fn: () => T) {
  let current!: T
  const Probe = defineComponent({
    setup() {
      current = fn()
      return () => null
    },
  })
  const wrapper = mount(Probe)
  return {
    result: {
      get current() {
        return current
      },
    },
    unmount: () => wrapper.unmount(),
    rerender: () => {},
  }
}

async function act(fn: () => void | Promise<void>) {
  await fn()
  await nextTick()
}


const initial = [{name: 'David'}, {name: 'Sam'}, {name: 'Julia'}];

const many = [
  {name: 'One'},
  {name: 'Two'},
  {name: 'Three'},
  {name: 'Four'},
  {name: 'Five'},
  {name: 'Six'},
  {name: 'Seven'},
  {name: 'Eight'},
  {name: 'Nine'},
  {name: 'Ten'},
  {name: 'Eleven'}
];

let getKey = item => item.name;
let filter = (item, text) => item.name.includes(text);

describe('useListData', function () {
  it('should construct a list using initial data', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'Julia']})
    );
    expect(result.current.items).toBe(initial);
    expect(result.current.selectedKeys).toEqual(new Set(['Sam', 'Julia']));
  });

  describe('addKeysToSelection', function () {
    it('should add selected keys', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam']})
      );
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.addKeysToSelection(['Julia']);
      });
      expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
      expect(result.current.selectedKeys).toEqual(new Set(['Sam', 'Julia']));
    });

    it('should support adding "all" to selected keys', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam']})
      );
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.addKeysToSelection('all');
      });
      expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
      expect(result.current.selectedKeys).toEqual('all');
    });

    it('should still return "all" if selected keys was already "all"', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: 'all'})
      );

      await act(() => {
        result.current.addKeysToSelection(['Same']);
      });
      expect(result.current.selectedKeys).toEqual('all');
    });
  });

  describe('removeKeysFromSelection', function () {
    it('should remove all keys', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'Julia']})
      );
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.removeKeysFromSelection('all');
      });
      expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
      expect(result.current.selectedKeys).toEqual(new Set());
    });

    it('should remove the selected keys', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'Julia']})
      );
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.removeKeysFromSelection(['Sam']);
      });
      expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
      expect(result.current.selectedKeys).toEqual(new Set(['Julia']));
    });

    it('should remove the selected keys from an "all" set', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: 'all'})
      );
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.removeKeysFromSelection(['Sam', 'David']);
      });
      expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
      expect(result.current.selectedKeys).toEqual(new Set(['Julia']));
    });

    it('should support removing "all"', async function () {
      let {result} = renderHook(() =>
        useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'Julia']})
      );
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.removeKeysFromSelection('all');
      });
      expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
      expect(result.current.selectedKeys).toEqual(new Set([]));
    });
  });

  it('should get an item by key', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    expect(result.current.getItem('Sam')).toBe(initial[1]);
  });

  it('should insert an item at an index', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insert(1, {name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(4);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toBe(initialResult.items[1]);
    expect(result.current.items[3]).toBe(initialResult.items[2]);
  });

  it('should insert multiple items at an index', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insert(1, {name: 'Devon'}, {name: 'Danni'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toEqual({name: 'Danni'});
    expect(result.current.items[3]).toBe(initialResult.items[1]);
    expect(result.current.items[4]).toBe(initialResult.items[2]);
  });

  it('should insert an item before another item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insertBefore('Sam', {name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(4);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toBe(initialResult.items[1]);
    expect(result.current.items[3]).toBe(initialResult.items[2]);
  });

  it('should insert multiple items before another item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insertBefore('Sam', {name: 'Devon'}, {name: 'Danni'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toEqual({name: 'Danni'});
    expect(result.current.items[3]).toBe(initialResult.items[1]);
    expect(result.current.items[4]).toBe(initialResult.items[2]);
  });

  it('should insert an item after another item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insertAfter('David', {name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(4);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toBe(initialResult.items[1]);
    expect(result.current.items[3]).toBe(initialResult.items[2]);
  });

  it('should insert multiple items after another item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insertAfter('David', {name: 'Devon'}, {name: 'Danni'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toEqual({name: 'Danni'});
    expect(result.current.items[3]).toBe(initialResult.items[1]);
    expect(result.current.items[4]).toBe(initialResult.items[2]);
  });

  it('should insert an prepend an item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.prepend({name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(4);
    expect(result.current.items[0]).toEqual({name: 'Devon'});
    expect(result.current.items[1]).toBe(initialResult.items[0]);
    expect(result.current.items[2]).toBe(initialResult.items[1]);
    expect(result.current.items[3]).toBe(initialResult.items[2]);
  });

  it('should insert an prepend multiple items', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.prepend({name: 'Devon'}, {name: 'Danni'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.items[0]).toEqual({name: 'Devon'});
    expect(result.current.items[1]).toEqual({name: 'Danni'});
    expect(result.current.items[2]).toBe(initialResult.items[0]);
    expect(result.current.items[3]).toBe(initialResult.items[1]);
    expect(result.current.items[4]).toBe(initialResult.items[2]);
  });

  it('should insert an append an item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.append({name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(4);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toBe(initialResult.items[1]);
    expect(result.current.items[2]).toBe(initialResult.items[2]);
    expect(result.current.items[3]).toEqual({name: 'Devon'});
  });

  it('should insert an append multiple items', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.append({name: 'Devon'}, {name: 'Danni'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toBe(initialResult.items[1]);
    expect(result.current.items[2]).toBe(initialResult.items[2]);
    expect(result.current.items[3]).toEqual({name: 'Devon'});
    expect(result.current.items[4]).toEqual({name: 'Danni'});
  });

  it("should not wipe the list state when inserting before with a target key that doesn't exist", async function () {
    let {result} = renderHook(() =>
      useListData({
        initialItems: initial,
        getKey,
        initialSelectedKeys: ['Sam', 'Julia'],
        initialFilterText: 'test'
      })
    );
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };
    expect(initialResult.items).toBe(initial);
    expect(initialResult.selectedKeys).toEqual(new Set(['Sam', 'Julia']));
    expect(initialResult.filterText).toBe('test');

    await act(() => {
      result.current.insertBefore('fakeKey', {name: 'Devon'});
    });

    expect(result.current.items).toBe(initialResult.items);
    expect(result.current.selectedKeys).toBe(initialResult.selectedKeys);
    expect(result.current.filterText).toBe(initialResult.filterText);
  });

  it("should not wipe the list state when inserting before with a target key that doesn't exist", async function () {
    let {result} = renderHook(() =>
      useListData({
        initialItems: initial,
        getKey,
        initialSelectedKeys: ['Sam', 'Julia'],
        initialFilterText: 'test'
      })
    );
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };
    expect(initialResult.items).toBe(initial);
    expect(initialResult.selectedKeys).toEqual(new Set(['Sam', 'Julia']));
    expect(initialResult.filterText).toBe('test');

    await act(() => {
      result.current.insertAfter('fakeKey', {name: 'Devon'});
    });

    expect(result.current.items).toBe(initialResult.items);
    expect(result.current.selectedKeys).toBe(initialResult.selectedKeys);
    expect(result.current.filterText).toBe(initialResult.filterText);
  });

  it('should insert items into a empty list regardless of the target key provided (insertBefore)', async function () {
    let {result} = renderHook(() => useListData({initialItems: [], getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insertBefore('fakeKey', {name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toEqual({name: 'Devon'});
  });

  it('should insert items into a empty list regardless of the target key provided (insertAfter)', async function () {
    let {result} = renderHook(() => useListData({initialItems: [], getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.insertAfter('fakeKey', {name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toEqual({name: 'Devon'});
  });

  it('should remove an item', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'Julia']})
    );
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.remove('Sam');
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(2);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).toBe(initialResult.items[2]);
    expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
    expect(result.current.selectedKeys).toEqual(new Set(['Julia']));
  });

  it('should preserve all selected value through a remove call', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: 'all'})
    );

    await act(() => {
      result.current.remove('Sam');
    });

    expect(result.current.selectedKeys).toEqual('all');
  });

  it('should change all selection to empty set if last item is removed', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: 'all'})
    );

    await act(() => {
      result.current.remove('Sam');
      result.current.remove('David');
      result.current.remove('Julia');
    });

    expect(result.current.selectedKeys).toEqual(new Set());
  });

  it('should remove multiple items', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'David', 'Julia']})
    );
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.remove('Sam', 'David');
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toBe(initialResult.items[2]);
    expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
    expect(result.current.selectedKeys).toEqual(new Set(['Julia']));
  });

  it('should remove the selected items', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: ['Sam', 'Julia']})
    );
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.removeSelectedItems();
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
    expect(result.current.selectedKeys).toEqual(new Set());
  });

  it('should remove the selected items with select all', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, getKey, initialSelectedKeys: 'all'})
    );
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.removeSelectedItems();
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(0);
    expect(result.current.selectedKeys).not.toBe(initialResult.selectedKeys);
    expect(result.current.selectedKeys).toEqual(new Set());
  });

  it('should update an item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.update('Sam', {name: 'Devon'});
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(3);
    expect(result.current.items[0]).toBe(initialResult.items[0]);
    expect(result.current.items[1]).not.toBe(initialResult.items[1]);
    expect(result.current.items[1]).toEqual({name: 'Devon'});
    expect(result.current.items[2]).toBe(initialResult.items[2]);
  });

  it('should move an item', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
    let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

    await act(() => {
      result.current.move('Sam', 0);
    });

    expect(result.current.items).not.toBe(initialResult.items);
    expect(result.current.items).toHaveLength(3);
    expect(result.current.items[0]).toBe(initialResult.items[1]);
    expect(result.current.items[1]).toBe(initialResult.items[0]);
    expect(result.current.items[2]).toBe(initialResult.items[2]);
  });

  describe('moveBefore', function () {
    it('should move an item before another item from before', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Three', ['One']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[1],
        many[0],
        many[2],
        many[3],
        many[4],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move an item before another item from after', async function () {
      let {result} = renderHook(() => useListData({initialItems: initial, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Sam', ['Julia']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(3);
      expect(result.current.items).toEqual([initial[0], initial[2], initial[1]]);
    });

    it('should move multiple subsequent items before another item from before', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Five', ['Two', 'Three']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[3],
        many[1],
        many[2],
        many[4],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple subsequent items before another item from after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Two', ['Five', 'Six']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[4],
        many[5],
        many[1],
        many[2],
        many[3],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple non-subsequent items before another item from before', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Five', ['One', 'Three']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[1],
        many[3],
        many[0],
        many[2],
        many[4],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple non-subsequent items before another item from after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Two', ['Four', 'Six']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[3],
        many[5],
        many[1],
        many[2],
        many[4],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple items before another item from both before and after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveBefore('Three', ['One', 'Five']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[1],
        many[0],
        many[4],
        many[2],
        many[3],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });
  });

  describe('moveAfter', function () {
    it('should move an item before another item from before', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Three', ['One']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[1],
        many[2],
        many[0],
        many[3],
        many[4],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move an item before another item from after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Three', ['Five']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[1],
        many[2],
        many[4],
        many[3],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple subsequent items before another item from before', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Five', ['Two', 'Three']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[3],
        many[4],
        many[1],
        many[2],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple subsequent items before another item from after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Two', ['Five', 'Six']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[1],
        many[4],
        many[5],
        many[2],
        many[3],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple non-subsequent items before another item from before', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Five', ['One', 'Three']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[1],
        many[3],
        many[4],
        many[0],
        many[2],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple non-subsequent items before another item from after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Two', ['Four', 'Six']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[1],
        many[3],
        many[5],
        many[2],
        many[4],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple items before another item from both before and after', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Three', ['One', 'Five']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[1],
        many[2],
        many[0],
        many[4],
        many[3],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple items before another item to after that item', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Five', ['Two', 'Three', 'Four']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[4],
        many[1],
        many[2],
        many[3],
        many[5],
        many[6],
        many[7],
        many[8],
        many[9],
        many[10]
      ]);
    });

    it('should move multiple items after that item', async function () {
      let {result} = renderHook(() => useListData({initialItems: many, getKey}));
      let initialItems = result.current.items;
      let initialSelectedKeys = result.current.selectedKeys;
      let initialFilterText = result.current.filterText;
      let initialResult = {
        items: initialItems,
        selectedKeys: initialSelectedKeys,
        filterText: initialFilterText,
        getItem: result.current.getItem.bind(result.current),
      };

      await act(() => {
        result.current.moveAfter('Seven', ['Nine', 'Ten', 'Eleven']);
      });

      expect(result.current.items).not.toBe(initialResult.items);
      expect(result.current.items).toHaveLength(11);
      expect(result.current.items).toEqual([
        many[0],
        many[1],
        many[2],
        many[3],
        many[4],
        many[5],
        many[6],
        many[8],
        many[9],
        many[10],
        many[7]
      ]);
    });
  });

  it('should support filtering', async function () {
    let {result} = renderHook(() =>
      useListData({initialItems: initial, filter, initialFilterText: 'Sa'})
    );

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toEqual({name: 'Sam'});
  });

  it('should support updating the filter text', async function () {
    let {result} = renderHook(() => useListData({initialItems: initial, filter}));

    expect(result.current.items).toHaveLength(3);
    expect(result.current.items).toEqual(initial);

    await act(() => {
      result.current.setFilterText('Da');
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]).toEqual({name: 'David'});
  });
});
