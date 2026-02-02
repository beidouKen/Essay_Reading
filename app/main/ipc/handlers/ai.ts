import { ipcMain } from 'electron'
import { CHANNELS } from '../channels'
import { createNotImplementedError } from '../../util/errors'

export function registerAiHandlers(): void {
  ipcMain.handle(CHANNELS['ai.generateFromText'], async () =>
    createNotImplementedError('ai.generateFromText (Stage5)')
  )
  ipcMain.handle(CHANNELS['ai.generateFromImage'], async () =>
    createNotImplementedError('ai.generateFromImage (Stage5)')
  )
}
