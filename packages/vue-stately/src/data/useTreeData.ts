/*
 * Port of `react-stately@3.51.0` `useTreeData`
 * (`packages/react-stately/src/data/useTreeData.ts` at
 * adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * adapted for Vue. Returned `items` / `selectedKeys` are live getters.
 * `TreeNode` is not publicized (use `TreeData<T>['items'][number]`).
 */

import {shallowRef} from 'vue'
import type {Key} from '../collections/types'

export interface TreeOptions<T extends object> {
  /** Initial root items in the tree. */
  initialItems?: T[]
  /** The keys for the initially selected items. */
  initialSelectedKeys?: Iterable<Key>
  /** A function that returns a unique key for an item object. */
  getKey?: (item: T) => Key
  /** A function that returns the children for an item object. */
  getChildren?: (item: T) => T[]
}

interface TreeNode<T extends object> {
  /** A unique key for the tree node. */
  key: Key
  /** The key of the parent node. */
  parentKey?: Key | null
  /** The value object for the tree node. */
  value: T
  /** Children of the tree node. */
  children: TreeNode<T>[] | null
}

export interface TreeData<T extends object> {
  /** The root nodes in the tree. */
  items: TreeNode<T>[]

  /** The keys of the currently selected items in the tree. */
  selectedKeys: Set<Key>

  /** Sets the selected keys. */
  setSelectedKeys(keys: Set<Key>): void

  /**
   * Gets a node from the tree by key.
   *
   * @param key - The key of the item to retrieve.
   */
  getItem(key: Key): TreeNode<T> | undefined

  /**
   * Inserts an item into a parent node as a child.
   *
   * @param parentKey - The key of the parent item to insert into. `null` for the root.
   * @param index - The index within the parent to insert into.
   * @param value - The value to insert.
   */
  insert(parentKey: Key | null, index: number, ...values: T[]): void

  /**
   * Inserts items into the list before the item at the given key.
   *
   * @param key - The key of the item to insert before.
   * @param values - The values to insert.
   */
  insertBefore(key: Key, ...values: T[]): void

  /**
   * Inserts items into the list after the item at the given key.
   *
   * @param key - The key of the item to insert after.
   * @param values - The values to insert.
   */
  insertAfter(key: Key, ...values: T[]): void

  /**
   * Appends an item into a parent node as a child.
   *
   * @param parentKey - The key of the parent item to insert into. `null` for the root.
   * @param value - The value to insert.
   */
  append(parentKey: Key | null, ...values: T[]): void

  /**
   * Prepends an item into a parent node as a child.
   *
   * @param parentKey - The key of the parent item to insert into. `null` for the root.
   * @param value - The value to insert.
   */
  prepend(parentKey: Key | null, ...value: T[]): void

  /**
   * Removes an item from the tree by its key.
   *
   * @param key - The key of the item to remove.
   */
  remove(...keys: Key[]): void

  /**
   * Removes all items from the tree that are currently
   * in the set of selected items.
   */
  removeSelectedItems(): void

  /**
   * Moves an item within the tree.
   *
   * @param key - The key of the item to move.
   * @param toParentKey - The key of the new parent to insert into. `null` for the root.
   * @param index - The index within the new parent to insert at.
   */
  move(key: Key, toParentKey: Key | null, index: number): void

  /**
   * Moves one or more items before a given key.
   *
   * @param key - The key of the item to move the items before.
   * @param keys - The keys of the items to move.
   */
  moveBefore(key: Key, keys: Iterable<Key>): void

  /**
   * Moves one or more items after a given key.
   *
   * @param key - The key of the item to move the items after.
   * @param keys - The keys of the items to move.
   */
  moveAfter(key: Key, keys: Iterable<Key>): void

  /**
   * Updates an item in the tree.
   *
   * @param key - The key of the item to update.
   * @param newValue - The new value for the item.
   */
  update(key: Key, newValue: T): void
}

interface TreeDataState<T extends object> {
  items: TreeNode<T>[]
  nodeMap: Map<Key, TreeNode<T>>
}

/**
 * Manages state for an immutable tree data structure, and provides convenience methods to
 * update the data over time.
 */
export function useTreeData<T extends object>(options: TreeOptions<T>): TreeData<T> {
  const {
    initialItems = [],
    initialSelectedKeys,
    getKey = (item: any) => item.id ?? item.key,
    getChildren = (item: any) => item.children,
  } = options

  function buildTree(
    initialItems: T[] | null = [],
    map: Map<Key, TreeNode<T>>,
    parentKey?: Key | null,
  ): TreeDataState<T> {
    if (initialItems == null) {
      initialItems = []
    }
    return {
      items: initialItems.map((item) => {
        const node: TreeNode<T> = {
          key: getKey(item),
          parentKey: parentKey ?? null,
          value: item,
          children: null,
        }

        node.children = buildTree(getChildren(item), map, node.key).items
        map.set(node.key, node)
        return node
      }),
      nodeMap: map,
    }
  }

  const tree = shallowRef<TreeDataState<T>>(buildTree(initialItems, new Map()))
  const selectedKeysRef = shallowRef(new Set<Key>(initialSelectedKeys || []))

  function updateTree(
    items: TreeNode<T>[],
    key: Key | null,
    update: (node: TreeNode<T>) => TreeNode<T> | null,
    originalMap: Map<Key, TreeNode<T>>,
  ): TreeDataState<T> {
    let node = key == null ? null : originalMap.get(key)
    if (node == null) {
      return {items, nodeMap: originalMap}
    }
    const map = new Map<Key, TreeNode<T>>(originalMap)

    // Create a new node. If null, then delete the node, otherwise replace.
    let newNode = update(node)
    if (newNode == null) {
      deleteNode(node, map)
    } else {
      addNode(newNode, map)
    }

    // Walk up the tree and update each parent to refer to the new children.
    while (node && node.parentKey) {
      const nextParent: TreeNode<T> = map.get(node.parentKey)!
      const copy: TreeNode<T> = {
        key: nextParent.key,
        parentKey: nextParent.parentKey,
        value: nextParent.value,
        children: null,
      }

      let children: TreeNode<T>[] | null = nextParent.children
      if (newNode == null && children) {
        children = children.filter((c: TreeNode<T>) => c !== node)
      }

      copy.children =
        children?.map((child: TreeNode<T>) => {
          if (child === node) {
            // newNode cannot be null here due to the above filter.
            return newNode!
          }

          return child
        }) ?? null

      map.set(copy.key, copy)

      newNode = copy
      node = nextParent
    }

    if (newNode == null) {
      items = items.filter((c) => c !== node)
    }

    return {
      items: items.map((item) => {
        if (item === node) {
          // newNode cannot be null here due to the above filter.
          return newNode!
        }

        return item
      }),
      nodeMap: map,
    }
  }

  function addNode(node: TreeNode<T>, map: Map<Key, TreeNode<T>>) {
    map.set(node.key, node)
    if (node.children) {
      for (const child of node.children) {
        addNode(child, map)
      }
    }
  }

  function deleteNode(node: TreeNode<T>, map: Map<Key, TreeNode<T>>) {
    map.delete(node.key)
    if (node.children) {
      for (const child of node.children) {
        deleteNode(child, map)
      }
    }
  }

  const treeData: TreeData<T> = {
    get items() {
      return tree.value.items
    },
    get selectedKeys() {
      return selectedKeysRef.value
    },
    setSelectedKeys(keys: Set<Key>) {
      selectedKeysRef.value = keys
    },
    getItem(key: Key) {
      return tree.value.nodeMap.get(key)
    },
    insert(parentKey: Key | null, index: number, ...values: T[]) {
      const {items, nodeMap: originalMap} = tree.value
      const {items: newNodes, nodeMap: newMap} = buildTree(values, new Map(originalMap), parentKey)

      // If parentKey is null, insert into the root.
      if (parentKey == null) {
        tree.value = {
          items: [...items.slice(0, index), ...newNodes, ...items.slice(index)],
          nodeMap: newMap,
        }
        return
      }

      // Otherwise, update the parent node and its ancestors.
      tree.value = updateTree(
        items,
        parentKey,
        (parentNode) => ({
          key: parentNode.key,
          parentKey: parentNode.parentKey,
          value: parentNode.value,
          children: [
            ...parentNode.children!.slice(0, index),
            ...newNodes,
            ...parentNode.children!.slice(index),
          ],
        }),
        newMap,
      )
    },
    insertBefore(key: Key, ...values: T[]): void {
      const {items, nodeMap} = tree.value
      const node = nodeMap.get(key)
      if (!node) {
        return
      }

      const parentNode = nodeMap.get(node.parentKey!)
      const nodes = parentNode ? parentNode.children : items
      const index = nodes!.indexOf(node)
      treeData.insert(parentNode?.key ?? null, index, ...values)
    },
    insertAfter(key: Key, ...values: T[]): void {
      const {items, nodeMap} = tree.value
      const node = nodeMap.get(key)
      if (!node) {
        return
      }

      const parentNode = nodeMap.get(node.parentKey!)
      const nodes = parentNode ? parentNode.children : items
      const index = nodes!.indexOf(node)
      treeData.insert(parentNode?.key ?? null, index + 1, ...values)
    },
    prepend(parentKey: Key | null, ...values: T[]) {
      treeData.insert(parentKey, 0, ...values)
    },
    append(parentKey: Key | null, ...values: T[]) {
      if (parentKey == null) {
        treeData.insert(null, tree.value.items.length, ...values)
      } else {
        const parentNode = tree.value.nodeMap.get(parentKey)
        if (!parentNode) {
          return
        }

        treeData.insert(parentKey, parentNode.children!.length, ...values)
      }
    },
    remove(...keys: Key[]) {
      if (keys.length === 0) {
        return
      }

      let newItems = tree.value.items
      let prevMap = tree.value.nodeMap
      let newTree!: TreeDataState<T>
      for (const key of keys) {
        newTree = updateTree(newItems, key, () => null, prevMap)
        prevMap = newTree.nodeMap
        newItems = newTree.items
      }

      tree.value = newTree

      const selection = new Set(selectedKeysRef.value)
      for (const key of selectedKeysRef.value) {
        if (!newTree.nodeMap.has(key)) {
          selection.delete(key)
        }
      }

      selectedKeysRef.value = selection
    },
    removeSelectedItems() {
      treeData.remove(...selectedKeysRef.value)
    },
    move(key: Key, toParentKey: Key | null, index: number) {
      const {items, nodeMap: originalMap} = tree.value
      let current = toParentKey
      while (current != null) {
        if (current === key) {
          throw new Error('Cannot move an item to be a child of itself.')
        }
        current = originalMap.get(current)?.parentKey ?? null
      }

      const node = originalMap.get(key)
      if (!node) {
        return
      }

      const {items: newItems, nodeMap: newMap} = updateTree(items, key, () => null, originalMap)

      const movedNode = {
        ...node,
        parentKey: toParentKey,
      }

      // If parentKey is null, insert into the root.
      if (toParentKey == null) {
        addNode(movedNode, newMap)
        tree.value = {
          items: [...newItems.slice(0, index), movedNode, ...newItems.slice(index)],
          nodeMap: newMap,
        }
        return
      }

      // Otherwise, update the parent node and its ancestors.
      tree.value = updateTree(
        newItems,
        toParentKey,
        (parentNode) => ({
          key: parentNode.key,
          parentKey: parentNode.parentKey,
          value: parentNode.value,
          children: [
            ...parentNode.children!.slice(0, index),
            movedNode,
            ...parentNode.children!.slice(index),
          ],
        }),
        newMap,
      )
    },
    moveBefore(key: Key, keys: Iterable<Key>) {
      const prevState = tree.value
      const {items, nodeMap} = prevState
      const node = nodeMap.get(key)
      if (!node) {
        return
      }
      const toParentKey = node.parentKey ?? null
      let parent: null | TreeNode<T> = null
      if (toParentKey != null) {
        parent = nodeMap.get(toParentKey) ?? null
      }
      const toIndex = parent?.children ? parent.children.indexOf(node) : items.indexOf(node)
      tree.value = moveItems(prevState, keys, parent, toIndex, updateTree, addNode)
    },
    moveAfter(key: Key, keys: Iterable<Key>) {
      const prevState = tree.value
      const {items, nodeMap} = prevState
      const node = nodeMap.get(key)
      if (!node) {
        return
      }
      const toParentKey = node.parentKey ?? null
      let parent: null | TreeNode<T> = null
      if (toParentKey != null) {
        parent = nodeMap.get(toParentKey) ?? null
      }
      let toIndex = parent?.children ? parent.children.indexOf(node) : items.indexOf(node)
      toIndex++
      tree.value = moveItems(prevState, keys, parent, toIndex, updateTree, addNode)
    },
    update(oldKey: Key, newValue: T) {
      const {items, nodeMap: originalMap} = tree.value
      tree.value = updateTree(
        items,
        oldKey,
        (oldNode) => {
          const node: TreeNode<T> = {
            key: oldNode.key,
            parentKey: oldNode.parentKey,
            value: newValue,
            children: null,
          }

          const built = buildTree(getChildren(newValue), originalMap, node.key)
          node.children = built.items
          return node
        },
        originalMap,
      )
    },
  }

  return treeData
}

function moveItems<T extends object>(
  state: TreeDataState<T>,
  keys: Iterable<Key>,
  toParent: TreeNode<T> | null,
  toIndex: number,
  updateTree: (
    items: TreeNode<T>[],
    key: Key | null,
    update: (node: TreeNode<T>) => TreeNode<T> | null,
    originalMap: Map<Key, TreeNode<T>>,
  ) => TreeDataState<T>,
  addNode: (node: TreeNode<T>, map: Map<Key, TreeNode<T>>) => void,
): TreeDataState<T> {
  const {items, nodeMap} = state

  let parent = toParent
  const removeKeys = new Set(keys)
  while (parent != null) {
    if (removeKeys.has(parent.key)) {
      throw new Error('Cannot move an item to be a child of itself.')
    }
    parent = parent.parentKey != null ? (nodeMap.get(parent.parentKey) ?? null) : null
  }

  const originalToIndex = toIndex

  const keyArray = Array.isArray(keys) ? keys : [...keys]
  // depth first search to put keys in order
  const inOrderKeys: Map<Key, number> = new Map()
  const removedItems: Array<TreeNode<T>> = []
  let newItems = items
  let newMap = nodeMap
  let i = 0

  function traversal(node: {children?: TreeNode<T>[] | null} | null, hooks: {
    inorder?: (node: TreeNode<T>) => void
    postorder?: (node: TreeNode<T>) => void
  }) {
    hooks.inorder?.(node as TreeNode<T>)
    if (node != null) {
      for (const child of node.children ?? []) {
        traversal(child, hooks)
        hooks.postorder?.(child)
      }
    }
  }

  function inorder(child: TreeNode<T>) {
    // in-order so we add items as we encounter them in the tree, then we can insert them in expected order later
    if (keyArray.includes(child.key)) {
      inOrderKeys.set(child.key, i++)
    }
  }

  function postorder(child: TreeNode<T>) {
    // remove items and update the tree from the leaves and work upwards toward the root, this way
    // we don't copy child node references from parents inadvertently
    if (keyArray.includes(child.key)) {
      removedItems.push({...newMap.get(child.key)!, parentKey: toParent?.key ?? null})
      const {items: nextItems, nodeMap: nextMap} = updateTree(newItems, child.key, () => null, newMap)
      newItems = nextItems
      newMap = nextMap
    }
    // decrement the index if the child being removed is in the target parent and before the target index
    // the root node is special, it is null, and will not have a key, however, a parentKey can still point to it
    if (
      (child.parentKey === toParent || child.parentKey === toParent?.key) &&
      keyArray.includes(child.key) &&
      (toParent?.children ? toParent.children.indexOf(child) : items.indexOf(child)) < originalToIndex
    ) {
      toIndex--
    }
  }

  traversal({children: items}, {inorder, postorder})

  const inOrderItems = removedItems.sort((a, b) =>
    inOrderKeys.get(a.key)! > inOrderKeys.get(b.key)! ? 1 : -1,
  )
  // If parentKey is null, insert into the root.
  if (!toParent || toParent.key == null) {
    inOrderItems.forEach((movedNode) => {
      addNode(movedNode, newMap)
    })
    return {
      items: [...newItems.slice(0, toIndex), ...inOrderItems, ...newItems.slice(toIndex)],
      nodeMap: newMap,
    }
  }

  // Otherwise, update the parent node and its ancestors.
  return updateTree(
    newItems,
    toParent.key,
    (parentNode) => ({
      key: parentNode.key,
      parentKey: parentNode.parentKey,
      value: parentNode.value,
      children: [
        ...parentNode.children!.slice(0, toIndex),
        ...inOrderItems,
        ...parentNode.children!.slice(toIndex),
      ],
    }),
    newMap,
  )
}
