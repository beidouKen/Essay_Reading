import type { Annotation } from '@shared/types'
import { getDb } from '../index'

function rowToAnnotation(row: {
  id: string
  paper_id: string
  page: number
  type: string
  rects_json: string
  color: string | null
  created_at: number
}): Annotation {
  return {
    id: row.id,
    paperId: row.paper_id,
    page: row.page,
    type: row.type as Annotation['type'],
    rects: JSON.parse(row.rects_json) as Annotation['rects'],
    color: row.color ?? undefined,
    createdAt: String(row.created_at)
  }
}

export function create(a: Omit<Annotation, 'id' | 'createdAt'> & { id: string; createdAt: number }): Annotation {
  const db = getDb()
  db.prepare(
    `INSERT INTO annotations (id, paper_id, page, type, rects_json, color, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    a.id,
    a.paperId,
    a.page,
    a.type,
    JSON.stringify(a.rects),
    a.color ?? null,
    a.createdAt
  )
  return {
    id: a.id,
    paperId: a.paperId,
    page: a.page,
    type: a.type,
    rects: a.rects,
    color: a.color,
    createdAt: String(a.createdAt)
  }
}

export function listByPaperPage(paperId: string, page: number): Annotation[] {
  const db = getDb()
  const rows = db
    .prepare(
      `SELECT id, paper_id, page, type, rects_json, color, created_at
       FROM annotations WHERE paper_id = ? AND page = ?
       ORDER BY created_at`
    )
    .all(paperId, page) as Array<{
    id: string
    paper_id: string
    page: number
    type: string
    rects_json: string
    color: string | null
    created_at: number
  }>
  return rows.map(rowToAnnotation)
}

export function deleteById(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM annotations WHERE id = ?').run(id)
}
