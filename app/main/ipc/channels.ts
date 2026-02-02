/** IPC channel 名集中管理，签名固定 */

export const CHANNELS = {
  // system
  'system.ping': 'system.ping',
  'system.getSettings': 'system.getSettings',
  'system.setSettings': 'system.setSettings',
  'system.openFileDialog': 'system.openFileDialog',
  'system.debugResolvePaperPdfPath': 'system.debugResolvePaperPdfPath',

  // paper
  'paper.list': 'paper.list',
  'paper.importPdf': 'paper.importPdf',
  'paper.get': 'paper.get',
  'paper.markOpened': 'paper.markOpened',

  // annotation
  'annotation.create': 'annotation.create',
  'annotation.listByPaperPage': 'annotation.listByPaperPage',
  'annotation.delete': 'annotation.delete',

  // note
  'note.create': 'note.create',
  'note.update': 'note.update',
  'note.get': 'note.get',
  'note.listByPaper': 'note.listByPaper',

  // noteAnchor
  'noteAnchor.create': 'noteAnchor.create',
  'noteAnchor.listByPaper': 'noteAnchor.listByPaper',

  // ai (Stage5 stub)
  'ai.generateFromText': 'ai.generateFromText',
  'ai.generateFromImage': 'ai.generateFromImage'
} as const

export type ChannelName = keyof typeof CHANNELS
