import { ipcMain } from 'electron'
import { CHANNELS } from '../channels'
import { createNotImplementedError } from '../../util/errors'

export function registerNoteHandlers(): void {
  ipcMain.handle(CHANNELS['note.create'], async () => createNotImplementedError('note.create'))
  ipcMain.handle(CHANNELS['note.update'], async () => createNotImplementedError('note.update'))
  ipcMain.handle(CHANNELS['note.get'], async () => createNotImplementedError('note.get'))
  ipcMain.handle(CHANNELS['note.listByPaper'], async () => createNotImplementedError('note.listByPaper'))
  ipcMain.handle(CHANNELS['noteAnchor.create'], async () => createNotImplementedError('noteAnchor.create'))
  ipcMain.handle(CHANNELS['noteAnchor.listByPaper'], async () => createNotImplementedError('noteAnchor.listByPaper'))
}
