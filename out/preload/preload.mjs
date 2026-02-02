import { contextBridge, ipcRenderer } from "electron";
console.log("[preload] loaded");
const CHANNELS = {
  "system.ping": "system.ping",
  "system.getSettings": "system.getSettings",
  "system.setSettings": "system.setSettings",
  "system.openFileDialog": "system.openFileDialog",
  "system.debugResolvePaperPdfPath": "system.debugResolvePaperPdfPath",
  "paper.list": "paper.list",
  "paper.importPdf": "paper.importPdf",
  "paper.get": "paper.get",
  "paper.markOpened": "paper.markOpened",
  "annotation.create": "annotation.create",
  "annotation.listByPaperPage": "annotation.listByPaperPage",
  "annotation.delete": "annotation.delete",
  "note.create": "note.create",
  "note.update": "note.update",
  "note.get": "note.get",
  "note.listByPaper": "note.listByPaper",
  "noteAnchor.create": "noteAnchor.create",
  "noteAnchor.listByPaper": "noteAnchor.listByPaper",
  "ai.generateFromText": "ai.generateFromText",
  "ai.generateFromImage": "ai.generateFromImage"
};
contextBridge.exposeInMainWorld("api", {
  system: {
    ping: () => ipcRenderer.invoke(CHANNELS["system.ping"]),
    getSettings: () => ipcRenderer.invoke(CHANNELS["system.getSettings"]),
    setSettings: (partial) => ipcRenderer.invoke(CHANNELS["system.setSettings"], partial),
    openFileDialog: (options) => ipcRenderer.invoke(CHANNELS["system.openFileDialog"], options),
    debugResolvePaperPdfPath: (payload) => ipcRenderer.invoke(CHANNELS["system.debugResolvePaperPdfPath"], payload)
  },
  paper: {
    list: (...args) => ipcRenderer.invoke(CHANNELS["paper.list"], ...args),
    importPdf: (...args) => ipcRenderer.invoke(CHANNELS["paper.importPdf"], ...args),
    get: (...args) => ipcRenderer.invoke(CHANNELS["paper.get"], ...args),
    markOpened: (...args) => ipcRenderer.invoke(CHANNELS["paper.markOpened"], ...args)
  },
  annotation: {
    create: (payload) => ipcRenderer.invoke(CHANNELS["annotation.create"], payload),
    listByPaperPage: (payload) => ipcRenderer.invoke(CHANNELS["annotation.listByPaperPage"], payload),
    delete: (payload) => ipcRenderer.invoke(CHANNELS["annotation.delete"], payload)
  },
  note: {
    create: (...args) => ipcRenderer.invoke(CHANNELS["note.create"], ...args),
    update: (...args) => ipcRenderer.invoke(CHANNELS["note.update"], ...args),
    get: (...args) => ipcRenderer.invoke(CHANNELS["note.get"], ...args),
    listByPaper: (...args) => ipcRenderer.invoke(CHANNELS["note.listByPaper"], ...args)
  },
  noteAnchor: {
    create: (...args) => ipcRenderer.invoke(CHANNELS["noteAnchor.create"], ...args),
    listByPaper: (...args) => ipcRenderer.invoke(CHANNELS["noteAnchor.listByPaper"], ...args)
  },
  ai: {
    generateFromText: (...args) => ipcRenderer.invoke(CHANNELS["ai.generateFromText"], ...args),
    generateFromImage: (...args) => ipcRenderer.invoke(CHANNELS["ai.generateFromImage"], ...args)
  }
});
