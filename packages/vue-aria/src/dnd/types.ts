/*
 * Official DnD item types from `@react-types/shared` `dnd.d.ts`
 * (adobe/react-spectrum@740c6c5c4a717ca8c82fc4d15d199f6166cd42dc),
 * the subset re-exported by `react-aria/useClipboard`.
 */

export interface DragItem {
  [type: string]: string
}

export interface TextDropItem {
  /** The item kind. */
  kind: 'text'
  /**
   * The drag types available for this item.
   * These are often mime types, but may be custom app-specific types.
   */
  types: Set<string>
  /** Returns the data for the given type as a string. */
  getText(type: string): Promise<string>
}

export interface FileDropItem {
  /** The item kind. */
  kind: 'file'
  /** The file type (usually a mime type). */
  type: string
  /** The file name. */
  name: string
  /** Returns the contents of the file as a blob. */
  getFile(): Promise<File>
  /** Returns the contents of the file as a string. */
  getText(): Promise<string>
}

export interface DirectoryDropItem {
  /** The item kind. */
  kind: 'directory'
  /** The directory name. */
  name: string
  /** Returns the entries contained within the directory. */
  getEntries(): AsyncIterable<FileDropItem | DirectoryDropItem>
}

export type DropItem = TextDropItem | FileDropItem | DirectoryDropItem
