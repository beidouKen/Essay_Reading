/** Stage0 类型定义，字段名与 DB/API 一致 */

export type NotesPanelMode = 'collapsed' | 'peek' | 'wide'

export interface AppSettings {
  notesPanel: {
    mode: NotesPanelMode
    width: number
  }
}

/** Stage3: 标注类型 */
export type AnnotationType = 'highlight' | 'underline' | 'rect'
export type NoteKind = 'anchored' | 'global'
export type NoteSource = 'manual' | 'ai'

/** Stage3: 归一化坐标 0~1，相对当前页内容区域 */
export interface Rect01 {
  x: number
  y: number
  w: number
  h: number
}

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

/** Stage3: 标注（rects 为归一化坐标数组） */
export interface Annotation {
  id: string
  paperId: string
  page: number
  type: AnnotationType
  rects: Rect01[]
  color?: string
  createdAt: string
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
