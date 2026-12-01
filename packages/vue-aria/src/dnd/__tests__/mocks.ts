/*
 * Vue-equivalent of official `packages/react-aria/test/dnd/mocks.js`
 * (adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc).
 */

export class DataTransferItem {
  kind: string
  type: string
  _data: any

  constructor(type: string, data: any, kind = 'string') {
    this.kind = kind
    this.type = type
    this._data = data
  }

  getAsString(callback: (data: string) => void) {
    if (this.kind === 'string') {
      callback(this._data)
    }
  }

  getAsFile() {
    if (this.kind === 'file' && this._data instanceof FileSystemFileEntry) {
      return this._data._file
    }
  }

  webkitGetAsEntry() {
    if (this.kind === 'file') {
      return this._data
    }
  }
}

export class FileSystemFileEntry {
  isFile = true
  isDirectory = false
  name: string
  _file: File

  constructor(file: File) {
    this.name = file.name
    this._file = file
  }

  file(cb: (file: File) => void) {
    cb(this._file)
  }
}

export class FileSystemDirectoryEntry {
  isFile = false
  isDirectory = true
  name: string
  _entries: any[]

  constructor(name: string, entries: any[]) {
    this.name = name
    this._entries = entries
  }

  createReader() {
    return new FileSystemDirectoryReader(this._entries)
  }
}

class FileSystemDirectoryReader {
  _entries: any[]

  constructor(entries: any[]) {
    this._entries = entries
  }

  readEntries(cb: (entries: any[]) => void) {
    let entries = this._entries
    this._entries = []
    cb(entries)
  }
}

export class DataTransferItemList {
  _items: DataTransferItem[]

  constructor(items: DataTransferItem[] = []) {
    this._items = items
  }

  add(data: any, type?: string) {
    if (data instanceof File) {
      this._items.push(new DataTransferItem(data.type, new FileSystemFileEntry(data), 'file'))
    } else if (data instanceof FileSystemDirectoryEntry) {
      // Not supported in the real API but used for mocking...
      this._items.push(new DataTransferItem('', data, 'file'))
    } else {
      this._items.push(new DataTransferItem(type!, data))
    }
  }

  *[Symbol.iterator]() {
    yield* this._items
  }
}

export class DataTransfer {
  items: DataTransferItemList
  dropEffect: string
  effectAllowed: string
  _dragImage?: {node: any; x: number; y: number}

  constructor() {
    this.items = new DataTransferItemList()
    this.dropEffect = 'none'
    this.effectAllowed = 'all'
  }

  setDragImage(dragImage: any, x: number, y: number) {
    this._dragImage = {node: dragImage, x, y}
  }

  get types() {
    let types = new Set<string>()
    for (let item of this.items) {
      if (item.kind === 'file') {
        types.add('Files')
      } else {
        types.add(item.type)
      }
    }
    return [...types]
  }

  get files() {
    return this.items._items.filter((item) => item.kind === 'file').map((item) => item.getAsFile())
  }

  getData(type: string) {
    return this.items._items.find((item) => item.kind === 'string' && item.type === type)?._data
  }

  clearData(type?: string) {
    if (type) {
      this.items._items = this.items._items.filter((item) => item.type !== type)
    } else {
      this.items._items = []
    }
  }
}

export class DragEvent extends MouseEvent {
  dataTransfer: DataTransfer

  constructor(type: string, init: MouseEventInit & {dataTransfer: DataTransfer}) {
    super(type, {...init, bubbles: true, cancelable: true, composed: true})
    this.dataTransfer = init.dataTransfer
  }
}

export class ClipboardEvent extends Event {
  clipboardData: DataTransfer

  constructor(type: string, init: EventInit & {clipboardData: DataTransfer}) {
    super(type, {...init, bubbles: true, cancelable: true, composed: true})
    this.clipboardData = init.clipboardData
  }
}
