import React, { useEffect, useState, useCallback } from 'react'
import type { NotesPanelMode } from '@shared/types'
import { SplitView } from './SplitView'
import {
  getNotesPanelMode,
  getNotesPanelWidth,
  setNotesPanelMode,
  setNotesPanelWidth,
  setStore,
  subscribe
} from '../state/store'

const PDF_PLACEHOLDER = (
  <div
    style={{
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f0f0f0',
      color: '#666',
      fontSize: 18
    }}
  >
    PDF Viewer Placeholder
  </div>
)

const MODES: NotesPanelMode[] = ['collapsed', 'peek', 'wide']
const MODE_LABELS: Record<NotesPanelMode, string> = {
  collapsed: '折叠',
  peek: '预览',
  wide: '宽屏'
}
const DEFAULT_PEEK = 360
const DEFAULT_WIDE = 720

interface MainLayoutProps {
  leftContent?: React.ReactNode
}

export function MainLayout({ leftContent }: MainLayoutProps): React.ReactElement {
  const [mode, setModeState] = useState<NotesPanelMode>(getNotesPanelMode())
  const [width, setWidthState] = useState(getNotesPanelWidth())

  useEffect(() => {
    const unsub = subscribe(() => {
      setModeState(getNotesPanelMode())
      setWidthState(getNotesPanelWidth())
    })
    return unsub
  }, [])

  useEffect(() => {
    window.api.system.getSettings().then((res) => {
      if (res && 'notesPanel' in res && !('code' in res)) {
        setStore(res)
        setModeState(res.notesPanel.mode)
        setWidthState(res.notesPanel.width)
      }
    })
  }, [])

  const handleModeChange = useCallback(
    (next: NotesPanelMode) => {
      setNotesPanelMode(next)
      let w = width
      if (next === 'collapsed') w = 36
      else if (next === 'peek') w = DEFAULT_PEEK
      else if (next === 'wide') w = DEFAULT_WIDE
      setNotesPanelWidth(w)
      window.api.system.setSettings({ notesPanel: { mode: next, width: w } }).then((res) => {
        if (res && 'code' in res) alert((res as { message: string }).message)
      })
    },
    [width]
  )

  const handleWidthChange = useCallback((w: number) => {
    setNotesPanelWidth(w)
    setWidthState(w)
    window.api.system.setSettings({ notesPanel: { width: w } }).then((res) => {
      if (res && 'code' in res) alert((res as { message: string }).message)
    })
  }, [])

  return (
    <SplitView
      left={leftContent ?? PDF_PLACEHOLDER}
      right={
        <div
          style={{
            height: '100%',
            background: '#fff',
            borderLeft: '1px solid #ddd',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div style={{ padding: 8, borderBottom: '1px solid #eee', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleModeChange(m)}
                style={{
                  padding: '4px 10px',
                  fontWeight: mode === m ? 'bold' : 'normal',
                  background: mode === m ? '#1a73e8' : '#e8e8e8',
                  color: mode === m ? '#fff' : '#333',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer'
                }}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
          {mode !== 'collapsed' && (
            <div style={{ flex: 1, padding: 12, overflow: 'auto', fontSize: 14 }}>
              NotesPanel 内容区域（{mode}，宽度 {width}px）
            </div>
          )}
          {mode === 'collapsed' && (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ writingMode: 'vertical-rl', color: '#999' }}>笔记</span>
            </div>
          )}
        </div>
      }
      rightWidth={width}
      onRightWidthChange={handleWidthChange}
      collapsed={mode === 'collapsed'}
    />
  )
}
