import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { CHANNELS } from '../channels'
import { createAppError, isAppError, E_BAD_REQUEST, E_DB } from '../../util/errors'
import { create, listByPaperPage, deleteById } from '../../db/repos/annotationRepo'
import { log } from '../../config/log'

const VALID_TYPES = ['highlight', 'underline', 'rect'] as const

function isValidRect(r: unknown): r is { x: number; y: number; w: number; h: number } {
  if (!r || typeof r !== 'object') return false
  const o = r as Record<string, unknown>
  const x = o.x
  const y = o.y
  const w = o.w
  const h = o.h
  if (typeof x !== 'number' || typeof y !== 'number' || typeof w !== 'number' || typeof h !== 'number') return false
  if (x < 0 || x > 1 || y < 0 || y > 1) return false
  if (w <= 0 || w > 1 || h <= 0 || h > 1) return false
  return true
}

function validateRectsJson(rectsJson: string): { x: number; y: number; w: number; h: number }[] {
  let arr: unknown[]
  try {
    arr = JSON.parse(rectsJson)
  } catch {
    throw createAppError(E_BAD_REQUEST, 'rects_json must be valid JSON array')
  }
  if (!Array.isArray(arr) || arr.length === 0) {
    throw createAppError(E_BAD_REQUEST, 'rects_json must be non-empty array')
  }
  const rects: { x: number; y: number; w: number; h: number }[] = []
  for (const r of arr) {
    if (!isValidRect(r)) {
      throw createAppError(E_BAD_REQUEST, 'Each rect must have x,y,w,h in [0,1] with 0<w,h<=1')
    }
    rects.push(r)
  }
  return rects
}

export function registerAnnotationHandlers(): void {
  ipcMain.handle(CHANNELS['annotation.create'], async (_event, payload: unknown) => {
    if (!payload || typeof payload !== 'object') {
      return createAppError(E_BAD_REQUEST, 'payload required')
    }
    const p = payload as Record<string, unknown>
    const paper_id = p.paper_id
    const page = p.page
    const type = p.type
    const rects_json = p.rects_json
    const color = p.color

    if (paper_id == null || typeof paper_id !== 'string' || !String(paper_id).trim()) {
      return createAppError(E_BAD_REQUEST, 'paper_id is required')
    }
    if (page == null || typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
      return createAppError(E_BAD_REQUEST, 'page must be positive integer')
    }
    if (type == null || typeof type !== 'string' || !VALID_TYPES.includes(type as (typeof VALID_TYPES)[number])) {
      return createAppError(E_BAD_REQUEST, 'type must be highlight | underline | rect')
    }
    if (rects_json == null || typeof rects_json !== 'string') {
      return createAppError(E_BAD_REQUEST, 'rects_json is required')
    }

    let rects: { x: number; y: number; w: number; h: number }[]
    try {
      rects = validateRectsJson(rects_json)
    } catch (e) {
      return isAppError(e) ? e : createAppError(E_BAD_REQUEST, String(e))
    }

    const colorStr = color != null && typeof color === 'string' ? color.trim() || undefined : undefined
    const id = randomUUID()
    const created_at = Date.now()

    try {
      const record = create({
        id,
        paperId: String(paper_id).trim(),
        page: Number(page),
        type: type as 'highlight' | 'underline' | 'rect',
        rects,
        color: colorStr,
        createdAt: created_at
      })
      log('[annotation.create]', { id: record.id, paper_id: record.paperId, page: record.page, type: record.type })
      return record
    } catch (e) {
      log('[annotation.create] failed', e)
      return createAppError(E_DB, String(e), e)
    }
  })

  ipcMain.handle(CHANNELS['annotation.listByPaperPage'], async (_event, payload: unknown) => {
    if (!payload || typeof payload !== 'object') {
      return createAppError(E_BAD_REQUEST, 'payload required')
    }
    const p = payload as Record<string, unknown>
    const paper_id = p.paper_id
    const page = p.page
    if (paper_id == null || typeof paper_id !== 'string' || !String(paper_id).trim()) {
      return createAppError(E_BAD_REQUEST, 'paper_id is required')
    }
    if (page == null || typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
      return createAppError(E_BAD_REQUEST, 'page must be positive integer')
    }
    try {
      const list = listByPaperPage(String(paper_id).trim(), Number(page))
      log('[annotation.listByPaperPage]', { paper_id: p.paper_id, page: p.page, count: list.length })
      return list
    } catch (e) {
      log('[annotation.listByPaperPage] failed', e)
      return createAppError(E_DB, String(e), e)
    }
  })

  ipcMain.handle(CHANNELS['annotation.delete'], async (_event, payload: unknown) => {
    if (!payload || typeof payload !== 'object') {
      return createAppError(E_BAD_REQUEST, 'payload required')
    }
    const p = payload as Record<string, unknown>
    const id = p.id
    if (id == null || typeof id !== 'string' || !String(id).trim()) {
      return createAppError(E_BAD_REQUEST, 'id is required')
    }
    try {
      deleteById(String(id).trim())
      log('[annotation.delete]', { id: p.id })
      return { ok: true }
    } catch (e) {
      log('[annotation.delete] failed', e)
      return createAppError(E_DB, String(e), e)
    }
  })
}
