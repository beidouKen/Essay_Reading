/** Stage0 类型定义，字段名与 DB/API 一致 */

export type NotesPanelMode = 'collapsed' | 'peek' | 'wide'

export interface AppSettings {
  notesPanel: {
    mode: NotesPanelMode
    width: number
  }
}

export type AnnotationType = 'highlight' | 'underline' | 'area'
export type NoteKind = 'anchored' | 'global'
export type NoteSource = 'manual' | 'ai'

export interface RectPdf {
  pageIndex: number
  x: number
  y: number
  width: number
  height: number
}

export interface Paper {
  id: string
  filePath: string
  title: string
  hash: string
  createdAt: string
  updatedAt: string
  lastOpenedAt?: string
}

export interface Annotation {
  id: string
  paperId: string
  type: AnnotationType
  rect: RectPdf
  color?: string
  text?: string
  createdAt: string
  updatedAt: string
}

export interface NoteAnchor {
  id: string
  noteId: string
  paperId: string
  rect: RectPdf
  createdAt: string
}

export interface Note {
  id: string
  paperId: string | null
  kind: NoteKind
  source: NoteSource
  content: string
  createdAt: string
  updatedAt: string
}
