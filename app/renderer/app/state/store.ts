import type { AppSettings, NotesPanelMode } from '@shared/types'

let state: AppSettings = {
  notesPanel: { mode: 'peek', width: 360 }
}

const listeners: Array<() => void> = []

export function getStore(): AppSettings {
  return state
}

export function setStore(partial: Partial<AppSettings>): void {
  state = {
    notesPanel: {
      mode: partial.notesPanel?.mode ?? state.notesPanel.mode,
      width: partial.notesPanel?.width ?? state.notesPanel.width
    }
  }
  listeners.forEach((fn) => fn())
}

export function getNotesPanelMode(): NotesPanelMode {
  return state.notesPanel.mode
}

export function getNotesPanelWidth(): number {
  return state.notesPanel.width
}

export function setNotesPanelMode(mode: NotesPanelMode): void {
  setStore({ notesPanel: { ...state.notesPanel, mode } })
}

export function setNotesPanelWidth(width: number): void {
  setStore({ notesPanel: { ...state.notesPanel, width } })
}

export function subscribe(fn: () => void): () => void {
  listeners.push(fn)
  return () => {
    const i = listeners.indexOf(fn)
    if (i >= 0) listeners.splice(i, 1)
  }
}
