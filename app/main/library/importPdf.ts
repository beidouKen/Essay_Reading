import { basename } from 'path'
import { existsSync, mkdirSync, copyFileSync } from 'fs'
import { randomUUID } from 'crypto'
import type { Paper } from '@shared/types'
import { createAppError, E_IMPORT_FAILED, E_HASH_FAILED, E_DB } from '../util/errors'
import { getPaperDir, getPaperPdfPath } from './paths'
import { sha256File } from './hash'
import { getByHash, insert } from '../db/repos/paperRepo'

export interface ImportPdfResult {
  paper: Paper
  duplicate: boolean
}

export async function importPdf(sourcePath: string): Promise<ImportPdfResult> {
  if (!sourcePath || typeof sourcePath !== 'string' || sourcePath.trim() === '') {
    throw createAppError(E_IMPORT_FAILED, 'sourcePath is required')
  }
  const path = sourcePath.trim()
  if (!existsSync(path)) {
    throw createAppError(E_IMPORT_FAILED, 'File does not exist')
  }
  const ext = path.toLowerCase().slice(path.lastIndexOf('.'))
  if (ext !== '.pdf') {
    throw createAppError(E_IMPORT_FAILED, 'Only .pdf files are supported')
  }

  let hash: string
  try {
    hash = await sha256File(path)
  } catch (e) {
    throw createAppError(E_HASH_FAILED, `Hash failed: ${String(e)}`, e)
  }

  const existing = getByHash(hash)
  if (existing) {
    console.log('[importPdf] duplicate, hash=', hash, 'existing id=', existing.id)
    return { paper: existing, duplicate: true }
  }

  const paperId = randomUUID()
  const now = Date.now()
  const paperDir = getPaperDir(paperId)
  const destPath = getPaperPdfPath(paperId)

  try {
    mkdirSync(paperDir, { recursive: true })
    copyFileSync(path, destPath)
    console.log('[importPdf] copy ok: source=', path, '-> dest=', destPath)
  } catch (e) {
    throw createAppError(E_IMPORT_FAILED, `Copy failed: ${String(e)}`, e)
  }

  const paper: Paper = {
    id: paperId,
    filePath: destPath,
    title: basename(path),
    hash,
    createdAt: String(now),
    updatedAt: String(now),
    lastOpenedAt: undefined
  }

  try {
    insert(paper)
    console.log('[importPdf] DB insert ok: id=', paperId, 'hash=', hash)
  } catch (e) {
    throw createAppError(E_DB, `DB insert failed: ${String(e)}`, e)
  }

  return { paper, duplicate: false }
}
