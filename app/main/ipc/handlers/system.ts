import * as fs from 'fs'
import { ipcMain, dialog } from 'electron'
import { CHANNELS } from '../channels'
import { loadSettings, saveSettings, type AppSettings } from '../../config/settings'
import type { AppError } from '../../util/errors'
import { getPaperPdfPath } from '../../library/paths'

let userDataPath: string = ''

export function setUserDataPath(path: string): void {
  userDataPath = path
}

export function registerSystemHandlers(): void {
  ipcMain.handle(CHANNELS['system.ping'], async (): Promise<{ ok: boolean }> => {
    return { ok: true }
  })

  ipcMain.handle(
    CHANNELS['system.openFileDialog'],
    async (
      _event,
      options: { filters?: { name: string; extensions: string[] }[]; properties?: string[] }
    ): Promise<{ canceled: boolean; path?: string; paths?: string[] } | AppError> => {
      try {
        const defaultFilters = [{ name: 'PDF', extensions: ['pdf'] }]
        const defaultProperties = ['openFile']
        const result = await dialog.showOpenDialog({
          filters: options?.filters ?? defaultFilters,
          properties: (options?.properties as ('openFile' | 'openDirectory' | 'multiSelections')[]) ?? defaultProperties
        })
        if (result.canceled) {
          return { canceled: true }
        }
        const paths = result.filePaths
        if (paths.length === 0) return { canceled: true }
        return { canceled: false, path: paths[0], paths }
      } catch (e) {
        return { code: 'E_DIALOG', message: String(e), detail: e }
      }
    }
  )

  ipcMain.handle(CHANNELS['system.getSettings'], async (): Promise<AppSettings | AppError> => {
    try {
      return loadSettings(userDataPath)
    } catch (e) {
      return { code: 'E_SETTINGS', message: String(e), detail: e }
    }
  })

  ipcMain.handle(
    CHANNELS['system.setSettings'],
    async (_event, partial: Partial<AppSettings>): Promise<AppSettings | AppError> => {
      try {
        return saveSettings(userDataPath, partial)
      } catch (e) {
        return { code: 'E_SETTINGS', message: String(e), detail: e }
      }
    }
  )

  ipcMain.handle(
    CHANNELS['system.debugResolvePaperPdfPath'],
    async (_event, payload: { paper_id: string }): Promise<{ paper_id: string; pdfPath: string; exists: boolean }> => {
      const paper_id = payload?.paper_id ?? ''
      const pdfPath = getPaperPdfPath(paper_id)
      const exists = fs.existsSync(pdfPath)
      return { paper_id, pdfPath, exists }
    }
  )
}
