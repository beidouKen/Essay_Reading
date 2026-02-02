import React, { useCallback, useRef, useState, useEffect } from 'react'
import { getNotesPanelWidth, setNotesPanelWidth, subscribe } from '../state/store'

const MIN_WIDTH = 200
const MAX_WIDTH = 900
const COLLAPSED_WIDTH = 36

interface SplitViewProps {
  left: React.ReactNode
  right: React.ReactNode
  rightWidth: number
  onRightWidthChange: (w: number) => void
  collapsed: boolean
}

export function SplitView({ left, right, rightWidth, onRightWidthChange, collapsed }: SplitViewProps): React.ReactElement {
  const [dragging, setDragging] = useState(false)
  const startX = useRef(0)
  const startW = useRef(0)

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (collapsed) return
      e.preventDefault()
      setDragging(true)
      startX.current = e.clientX
      startW.current = rightWidth
    },
    [collapsed, rightWidth]
  )

  useEffect(() => {
    if (!dragging) return
    const move = (e: MouseEvent) => {
      const delta = startX.current - e.clientX
      const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startW.current + delta))
      onRightWidthChange(next)
    }
    const up = () => setDragging(false)
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
  }, [dragging, onRightWidthChange])

  const showRight = true
  const width = collapsed ? COLLAPSED_WIDTH : rightWidth

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div style={{ flex: 1, minWidth: 0, overflow: 'auto' }}>{left}</div>
      {showRight && (
        <>
          <div
            onMouseDown={handleMouseDown}
            style={{
              width: 4,
              cursor: collapsed ? 'default' : 'col-resize',
              background: dragging ? '#888' : 'transparent',
              flexShrink: 0
            }}
          />
          <div style={{ width, flexShrink: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {right}
          </div>
        </>
      )}
    </div>
  )
}
