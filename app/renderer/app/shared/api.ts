/** Renderer 侧 window.api 类型声明，与 preload 白名单一致 */

import type { AppSettings } from '@shared/types'

export interface ApiPaper {
  list: (...args: unknown[]) => Promise<unknown>
  importPdf: (...args: unknown[]) => Promise<unknown>
  get: (...args: unknown[]) => Promise<unknown>
  markOpened: (...args: unknown[]) => Promise<unknown>
}

export interface ApiNote {
  create: (...args: unknown[]) => Promise<unknown>
  update: (...args: unknown[]) => Promise<unknown>
  get: (...args: unknown[]) => Promise<unknown>
  listByPaper: (...args: unknown[]) => Promise<unknown>
}

export interface ApiNoteAnchor {
  create: (...args: unknown[]) => Promise<unknown>
  listByPaper: (...args: unknown[]) => Promise<unknown>
}

export interface ApiAnnotation {
  create: (payload: {
    paper_id: string
    page: number
    type: string
    rects_json: string
    color?: string
  }) => Promise<import('@shared/types').Annotation | { code: string; message: string }>
  listByPaperPage: (payload: { paper_id: string; page: number }) => Promise<
    import('@shared/types').Annotation[] | { code: string; message: string }
  >
  delete: (payload: { id: string }) => Promise<{ ok: boolean } | { code: string; message: string }>
}

export interface ApiAi {
  generateFromText: (...args: unknown[]) => Promise<unknown>
  generateFromImage: (...args: unknown[]) => Promise<unknown>
}

export interface OpenFileDialogResult {
  canceled: boolean
  path?: string
  paths?: string[]
}

export interface ImportPdfResult {
  paper: import('@shared/types').Paper
  duplicate: boolean
}

declare global {
  interface Window {
    api: {
      system: {
        ping: () => Promise<{ ok: boolean }>
        getSettings: () => Promise<AppSettings | { code: string; message: string }>
        setSettings: (partial: Partial<AppSettings>) => Promise<AppSettings | { code: string; message: string }>
        openFileDialog: (options?: {
          filters?: { name: string; extensions: string[] }[]
          properties?: string[]
        }) => Promise<OpenFileDialogResult | { code: string; message: string }>
        debugResolvePaperPdfPath: (payload: { paper_id: string }) => Promise<{
          paper_id: string
          pdfPath: string
          exists: boolean
        }>
      }
      paper: ApiPaper
      annotation: ApiAnnotation
      note: ApiNote
      noteAnchor: ApiNoteAnchor
      ai: ApiAi
    }
  }
}

export {}
