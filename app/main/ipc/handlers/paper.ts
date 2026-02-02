import { ipcMain } from 'electron'
import { CHANNELS } from '../channels'
import { createNotImplementedError, createAppError, isAppError } from '../../util/errors'
import type { Paper } from '@shared/types'
import { importPdf } from '../../library/importPdf'
import { list, getById, type PaperListOrderBy } from '../../db/repos/paperRepo'

export function registerPaperHandlers(): void {
  ipcMain.handle(CHANNELS['paper.importPdf'], async (_event, sourcePath: unknown) => {
    if (sourcePath == null || typeof sourcePath !== 'string') {
      return createAppError('E_VALIDATION', 'sourcePath is required')
    }
    const path = String(sourcePath).trim()
    if (!path) {
      return createAppError('E_VALIDATION', 'sourcePath is required')
    }
    try {
      const result = await importPdf(path)
      return result
    } catch (e) {
      if (isAppError(e)) return e
      return createAppError('E_IMPORT_FAILED', String(e), e)
    }
  })

  ipcMain.handle(
    CHANNELS['paper.list'],
    async (
      _event,
      options?: { orderBy?: PaperListOrderBy; limit?: number; offset?: number }
    ): Promise<Paper[] | ReturnType<typeof createAppError>> => {
      try {
        const listResult = list({
          orderBy: options?.orderBy ?? 'last_opened_at',
          limit: options?.limit ?? 100,
          offset: options?.offset ?? 0
        })
        return listResult
      } catch (e) {
        return createAppError('E_DB', String(e), e)
      }
    }
  )

  ipcMain.handle(CHANNELS['paper.get'], async (_event, paperId: unknown) => {
    if (paperId == null || typeof paperId !== 'string') {
      return createAppError('E_VALIDATION', 'paperId is required')
    }
    try {
      const paper = getById(String(paperId))
      if (!paper) return createAppError('E_NOT_FOUND', 'Paper not found')
      return paper
    } catch (e) {
      return createAppError('E_DB', String(e), e)
    }
  })

  ipcMain.handle(CHANNELS['paper.markOpened'], async () => {
    return createNotImplementedError('paper.markOpened')
  })
}
