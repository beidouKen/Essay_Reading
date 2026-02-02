import { BrowserWindow } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'

const isDev = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV

function getPreloadPath(): string {
  const preloadInMain = join(__dirname, 'preload.js')
  const preloadMjsInMain = join(__dirname, 'preload.mjs')
  const preloadInPreloadDir = join(__dirname, '../preload/preload.mjs')
  if (existsSync(preloadInMain)) return preloadInMain
  if (existsSync(preloadMjsInMain)) return preloadMjsInMain
  if (existsSync(preloadInPreloadDir)) return preloadInPreloadDir
  return preloadInMain
}

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: getPreloadPath(),
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  if (isDev) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL ?? 'http://localhost:5173')
    win.webContents.openDevTools()
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}
