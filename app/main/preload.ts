console.log("[preload] loaded");

import { contextBridge, ipcRenderer } from 'electron'

const CHANNELS = {
  'system.ping': 'system.ping',
  'system.getSettings': 'system.getSettings',
  'system.setSettings': 'system.setSettings',
  'system.openFileDialog': 'system.openFileDialog',
  'system.debugResolvePaperPdfPath': 'system.debugResolvePaperPdfPath',
  'paper.list': 'paper.list',
  'paper.importPdf': 'paper.importPdf',
  'paper.get': 'paper.get',
  'paper.markOpened': 'paper.markOpened',
  'annotation.create': 'annotation.create',
  'annotation.listByPaperPage': 'annotation.listByPaperPage',
  'annotation.delete': 'annotation.delete',
  'note.create': 'note.create',
  'note.update': 'note.update',
  'note.get': 'note.get',
  'note.listByPaper': 'note.listByPaper',
  'noteAnchor.create': 'noteAnchor.create',
  'noteAnchor.listByPaper': 'noteAnchor.listByPaper',
  'ai.generateFromText': 'ai.generateFromText',
  'ai.generateFromImage': 'ai.generateFromImage'
} as const

contextBridge.exposeInMainWorld('api', {
  system: {
    ping: () => ipcRenderer.invoke(CHANNELS['system.ping']) as Promise<{ ok: boolean }>,
    getSettings: () => ipcRenderer.invoke(CHANNELS['system.getSettings']),
    setSettings: (partial: unknown) => ipcRenderer.invoke(CHANNELS['system.setSettings'], partial),
    openFileDialog: (options?: { filters?: { name: string; extensions: string[] }[]; properties?: string[] }) =>
      ipcRenderer.invoke(CHANNELS['system.openFileDialog'], options),
    debugResolvePaperPdfPath: (payload: { paper_id: string }) =>
      ipcRenderer.invoke(CHANNELS['system.debugResolvePaperPdfPath'], payload) as Promise<{
        paper_id: string
        pdfPath: string
        exists: boolean
      }>
  },
  paper: {
    list: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['paper.list'], ...args),
    importPdf: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['paper.importPdf'], ...args),
    get: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['paper.get'], ...args),
    markOpened: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['paper.markOpened'], ...args)
  },
  annotation: {
    create: (payload: { paper_id: string; page: number; type: string; rects_json: string; color?: string }) =>
      ipcRenderer.invoke(CHANNELS['annotation.create'], payload),
    listByPaperPage: (payload: { paper_id: string; page: number }) =>
      ipcRenderer.invoke(CHANNELS['annotation.listByPaperPage'], payload),
    delete: (payload: { id: string }) => ipcRenderer.invoke(CHANNELS['annotation.delete'], payload)
  },
  note: {
    create: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['note.create'], ...args),
    update: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['note.update'], ...args),
    get: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['note.get'], ...args),
    listByPaper: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['note.listByPaper'], ...args)
  },
  noteAnchor: {
    create: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['noteAnchor.create'], ...args),
    listByPaper: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['noteAnchor.listByPaper'], ...args)
  },
  ai: {
    generateFromText: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['ai.generateFromText'], ...args),
    generateFromImage: (...args: unknown[]) => ipcRenderer.invoke(CHANNELS['ai.generateFromImage'], ...args)
  }
})
