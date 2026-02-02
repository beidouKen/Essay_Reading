import type { Paper } from '@shared/types'
import { getDb } from '../index'

export type PaperListOrderBy = 'last_opened_at' | 'created_at'

export interface PaperListOptions {
  orderBy?: PaperListOrderBy
  limit?: number
  offset?: number
}

function rowToPaper(row: {
  id: string
  file_path: string
  title: string
  hash: string
  created_at: number
  updated_at: number
  last_opened_at: number | null
}): Paper {
  return {
    id: row.id,
    filePath: row.file_path,
    title: row.title,
    hash: row.hash,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    lastOpenedAt: row.last_opened_at != null ? String(row.last_opened_at) : undefined
  }
}

export function insert(paper: Paper): Paper {
  const db = getDb()
  db.prepare(
    `INSERT INTO papers (id, file_path, title, hash, created_at, updated_at, last_opened_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    paper.id,
    paper.filePath,
    paper.title,
    paper.hash,
    Number(paper.createdAt),
    Number(paper.updatedAt),
    paper.lastOpenedAt != null ? Number(paper.lastOpenedAt) : null
  )
  return paper
}

export function getByHash(fileHash: string): Paper | null {
  const db = getDb()
  const row = db.prepare(
    'SELECT id, file_path, title, hash, created_at, updated_at, last_opened_at FROM papers WHERE hash = ?'
  ).get(fileHash) as {
    id: string
    file_path: string
    title: string
    hash: string
    created_at: number
    updated_at: number
    last_opened_at: number | null
  } | undefined
  if (!row) return null
  return rowToPaper(row)
}

export function getById(paperId: string): Paper | null {
  const db = getDb()
  const row = db.prepare(
    'SELECT id, file_path, title, hash, created_at, updated_at, last_opened_at FROM papers WHERE id = ?'
  ).get(paperId) as {
    id: string
    file_path: string
    title: string
    hash: string
    created_at: number
    updated_at: number
    last_opened_at: number | null
  } | undefined
  if (!row) return null
  return rowToPaper(row)
}

export function list(options: PaperListOptions = {}): Paper[] {
  const { orderBy = 'last_opened_at', limit = 100, offset = 0 } = options
  const db = getDb()
  const orderClause =
    orderBy === 'last_opened_at'
      ? 'ORDER BY last_opened_at IS NULL, last_opened_at DESC'
      : 'ORDER BY created_at DESC'
  const rows = db
    .prepare(
      `SELECT id, file_path, title, hash, created_at, updated_at, last_opened_at
       FROM papers ${orderClause} LIMIT ? OFFSET ?`
    )
    .all(limit, offset) as Array<{
    id: string
    file_path: string
    title: string
    hash: string
    created_at: number
    updated_at: number
    last_opened_at: number | null
  }>
  return rows.map(rowToPaper)
}
