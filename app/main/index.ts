import { app } from 'electron'
import { createMainWindow } from './window'
import { getDb, closeDb } from './db'
import { setUserDataPath } from './ipc/handlers/system'
import { registerSystemHandlers } from './ipc/handlers/system'
import { registerPaperHandlers } from './ipc/handlers/paper'
import { registerAnnotationHandlers } from './ipc/handlers/annotation'
import { registerNoteHandlers } from './ipc/handlers/note'
import { registerAiHandlers } from './ipc/handlers/ai'
import { registerAppPdfProtocol } from './protocol'

let mainWindow: ReturnType<typeof createMainWindow> | null = null

function init(): void {
  const userData = app.getPath('userData')
  setUserDataPath(userData)
  getDb()
  registerAppPdfProtocol()
  registerSystemHandlers()
  registerPaperHandlers()
  registerAnnotationHandlers()
  registerNoteHandlers()
  registerAiHandlers()
}

app.whenReady().then(() => {
  init()
  mainWindow = createMainWindow()
})

app.on('window-all-closed', () => {
  closeDb()
  app.quit()
})

app.on('activate', () => {
  if (mainWindow === null) mainWindow = createMainWindow()
})
