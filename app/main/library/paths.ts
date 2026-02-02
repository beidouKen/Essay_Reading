import { join } from 'path'
import { app } from 'electron'

export function getUserDataDir(): string {
  return app.getPath('userData')
}

export function getDbPath(): string {
  return join(getUserDataDir(), 'app.db')
}

export function getLibraryRoot(): string {
  return join(getUserDataDir(), 'library')
}

export function getPaperDir(paperId: string): string {
  return join(getLibraryRoot(), 'papers', paperId)
}

export function getPaperPdfPath(paperId: string): string {
  return join(getPaperDir(paperId), 'original.pdf')
}

/** @deprecated 使用 getUserDataDir */
export function getUserDataPath(): string {
  return getUserDataDir()
}

/** @deprecated 使用 getLibraryRoot */
export function getLibraryPath(): string {
  return getLibraryRoot()
}
