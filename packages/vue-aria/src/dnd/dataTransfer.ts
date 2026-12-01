/*
 * Isolated subset of official `react-aria` `dnd/utils.ts` + `dnd/constants.ts`
 * (adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc) needed by
 * `useClipboard`: `writeToDataTransfer` / `readFromDataTransfer` and the
 * native / custom / generic MIME constants, plus file/directory factories.
 *
 * This is NOT a full port of official `dnd/utils.ts` (which also imports
 * `useDroppableCollectionState` and focus-visible modality helpers).
 * `DIRECTORY_DRAG_TYPE` and `is*DropItem` guards are intentionally not
 * publicized in this slice.
 */

import type {DirectoryDropItem, DragItem, DropItem, FileDropItem} from './types'

/** Native types that join multiple items with newlines when writing. */
export const NATIVE_DRAG_TYPES: Set<string> = new Set([
  'text/plain',
  'text/uri-list',
  'text/html',
])

/**
 * Official custom MIME for multi-item / multi-representation payloads.
 * Kept as `application/vnd.react-aria.items+json` for interoperability with
 * official React Aria and official tests — do not invent a vue-aria MIME.
 */
export const CUSTOM_DRAG_TYPE = 'application/vnd.react-aria.items+json'

/** Fallback mime for empty / unknown browser types. */
export const GENERIC_TYPE = 'application/octet-stream'

export function writeToDataTransfer(dataTransfer: DataTransfer, items: DragItem[]): void {
  // The data transfer API doesn't support more than one item of a given type at once.
  // In addition, only a small set of types are supported natively for transfer between applications.
  // We allow for both multiple items, as well as multiple representations of a single item.
  // In order to make our API work with the native API, we serialize all items to JSON and
  // store as a single native item. We only need to do this if there is more than one item
  // of the same type, or if an item has more than one representation. Otherwise the native
  // API is sufficient.
  //
  // The DataTransferItemList API also theoretically supports adding files, which would enable
  // dragging binary data out of the browser onto the user's desktop for example. Unfortunately,
  // this does not currently work in any browser, so it is not currently supported by our API.
  // See e.g. https://bugs.chromium.org/p/chromium/issues/detail?id=438479.
  let groupedByType = new Map<string, string[]>()
  let needsCustomData = false
  let customData: Array<Record<string, string>> = []
  for (let item of items) {
    let types = Object.keys(item)
    if (types.length > 1) {
      needsCustomData = true
    }

    let dataByType: Record<string, string> = {}
    for (let type of types) {
      let typeItems = groupedByType.get(type)
      if (!typeItems) {
        typeItems = []
        groupedByType.set(type, typeItems)
      } else {
        needsCustomData = true
      }

      let data = item[type]
      dataByType[type] = data
      typeItems.push(data)
    }

    customData.push(dataByType)
  }

  for (let [type, typeItems] of groupedByType) {
    if (NATIVE_DRAG_TYPES.has(type)) {
      // Only one item of a given type can be set on a data transfer.
      // Join all of the items together separated by newlines.
      let data = typeItems.join('\n')
      dataTransfer.items.add(data, type)
    } else {
      // Set data to the first item so we have access to the list of types.
      dataTransfer.items.add(typeItems[0], type)
    }
  }

  if (needsCustomData) {
    let data = JSON.stringify(customData)
    dataTransfer.items.add(data, CUSTOM_DRAG_TYPE)
  }
}

export function readFromDataTransfer(dataTransfer: DataTransfer): DropItem[] {
  let items: DropItem[] = []
  if (!dataTransfer) {
    return items
  }

  // If our custom drag type is available, use that. This is a JSON serialized
  // representation of all items in the drag, set when there are multiple items
  // of the same type, or an individual item has multiple representations.
  let hasCustomType = false
  if (dataTransfer.types.includes(CUSTOM_DRAG_TYPE)) {
    try {
      let data = dataTransfer.getData(CUSTOM_DRAG_TYPE)
      let parsed = JSON.parse(data)
      for (let item of parsed) {
        items.push({
          kind: 'text',
          types: new Set(Object.keys(item)),
          getText: (type) => Promise.resolve(item[type]),
        })
      }

      hasCustomType = true
    } catch {
      // ignore
    }
  }

  // Otherwise, map native drag items to items of a single representation.
  if (!hasCustomType) {
    let stringItems = new Map<string, string>()
    for (let item of dataTransfer.items) {
      if (item.kind === 'string') {
        // The data for all formats must be read here because the data transfer gets
        // cleared out after the event handler finishes. If the item has an empty string
        // as a type, the mime type is unknown. Map to a generic mime type instead.
        stringItems.set(item.type || GENERIC_TYPE, dataTransfer.getData(item.type))
      } else if (item.kind === 'file') {
        // Despite the name, webkitGetAsEntry is also implemented in Firefox and Edge.
        // In the future, we may use getAsFileSystemHandle instead, but that's currently
        // only implemented in Chrome.
        if (typeof item.webkitGetAsEntry === 'function') {
          let entry: FileSystemEntry | null = item.webkitGetAsEntry()
          // eslint-disable-next-line max-depth
          if (!entry) {
            // For some reason, Firefox includes an item with type image/png when copy
            // and pasting any file or directory (no matter the type), but returns `null` for both
            // item.getAsFile() and item.webkitGetAsEntry(). Safari works as expected. Ignore this
            // item if this happens. See https://bugzilla.mozilla.org/show_bug.cgi?id=1699743.
            // This was recently fixed in Chrome Canary: https://bugs.chromium.org/p/chromium/issues/detail?id=1175483.
            continue
          }

          // eslint-disable-next-line max-depth
          if (entry.isFile) {
            items.push(createFileItem(item.getAsFile()))
          } else if (entry.isDirectory) {
            items.push(createDirectoryItem(entry as FileSystemDirectoryEntry))
          }
        } else {
          // Assume it's a file.
          items.push(createFileItem(item.getAsFile()))
        }
      }
    }

    // All string items are different representations of the same item. There's no way to have
    // multiple string items at once in the current DataTransfer API.
    if (stringItems.size > 0) {
      items.push({
        kind: 'text',
        types: new Set(stringItems.keys()),
        getText: (type) => Promise.resolve(stringItems.get(type)!),
      })
    }
  }

  return items
}

function blobToString(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text()
  }

  // Safari doesn't have the Blob#text() method yet...
  return new Promise((resolve, reject) => {
    let reader = new FileReader()
    reader.onload = () => {
      resolve(reader.result as string)
    }

    reader.onerror = reject
    reader.readAsText(blob)
  })
}

function createFileItem(file: File | null): FileDropItem {
  if (!file) {
    throw new Error('No file provided')
  }
  return {
    kind: 'file',
    type: file.type || GENERIC_TYPE,
    name: file.name,
    getText: () => blobToString(file),
    getFile: () => Promise.resolve(file),
  }
}

function createDirectoryItem(entry: FileSystemDirectoryEntry): DirectoryDropItem {
  return {
    kind: 'directory',
    name: entry.name,
    getEntries: () => getEntries(entry),
  }
}

async function* getEntries(
  item: FileSystemDirectoryEntry,
): AsyncIterable<FileDropItem | DirectoryDropItem> {
  let reader = item.createReader()

  // We must call readEntries repeatedly because there may be a limit to the
  // number of entries that are returned at once.
  let entries: FileSystemEntry[]
  do {
    entries = await new Promise((resolve, reject) => {
      reader.readEntries(resolve, reject)
    })

    for (let entry of entries) {
      if (entry.isFile) {
        let file = await getEntryFile(entry as FileSystemFileEntry)
        yield createFileItem(file)
      } else if (entry.isDirectory) {
        yield createDirectoryItem(entry as FileSystemDirectoryEntry)
      }
    }
  } while (entries.length > 0)
}

function getEntryFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject))
}
