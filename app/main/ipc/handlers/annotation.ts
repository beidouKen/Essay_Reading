import { ipcMain } from 'electron'
import { CHANNELS } from '../channels'
import { createNotImplementedError } from '../../util/errors'

export function registerAnnotationHandlers(): void {
  ipcMain.handle(CHANNELS['annotation.create'], async () => createNotImplementedError('annotation.create'))
  ipcMain.handle(CHANNELS['annotation.listByPaper'], async () => createNotImplementedError('annotation.listByPaper'))
  ipcMain.handle(CHANNELS['annotation.delete'], async () => createNotImplementedError('annotation.delete'))
}
