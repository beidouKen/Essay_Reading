import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'
import type { AppSettings } from '@shared/types'

export type { AppSettings }

const DEFAULT_SETTINGS: AppSettings = {
  notesPanel: {
    mode: 'peek',
    width: 360
  }
}

export function getSettingsPath(userDataPath: string): string {
  return join(userDataPath, 'settings.json')
}

export function loadSettings(userDataPath: string): AppSettings {
  const path = getSettingsPath(userDataPath)
  if (!existsSync(path)) {
    return { ...DEFAULT_SETTINGS }
  }
  try {
    const raw = readFileSync(path, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    return {
      notesPanel: {
        mode: parsed.notesPanel?.mode ?? DEFAULT_SETTINGS.notesPanel.mode,
        width: typeof parsed.notesPanel?.width === 'number' ? parsed.notesPanel.width : DEFAULT_SETTINGS.notesPanel.width
      }
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(userDataPath: string, partial: Partial<AppSettings>): AppSettings {
  const current = loadSettings(userDataPath)
  const next: AppSettings = {
    notesPanel: {
      mode: partial.notesPanel?.mode ?? current.notesPanel.mode,
      width: typeof partial.notesPanel?.width === 'number' ? partial.notesPanel.width : current.notesPanel.width
    }
  }
  const path = getSettingsPath(userDataPath)
  writeFileSync(path, JSON.stringify(next, null, 2), 'utf-8')
  return next
}
