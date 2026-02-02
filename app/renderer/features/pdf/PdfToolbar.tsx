import React, { useState, useCallback } from 'react'
import { MIN_SCALE, MAX_SCALE, SCALE_STEP } from './PdfViewer'

interface PdfToolbarProps {
  currentPage: number
  totalPages: number
  scale: number
  onPageChange: (page: number) => void
  onScaleChange: (scale: number) => void
}

export function PdfToolbar({
  currentPage,
  totalPages,
  scale,
  onPageChange,
  onScaleChange
}: PdfToolbarProps): React.ReactElement {
  const [pageInput, setPageInput] = useState(String(currentPage))

  const goPrev = useCallback(() => {
    onPageChange(Math.max(1, currentPage - 1))
  }, [currentPage, onPageChange])

  const goNext = useCallback(() => {
    onPageChange(Math.min(totalPages, currentPage + 1))
  }, [currentPage, totalPages, onPageChange])

  const handlePageSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const n = parseInt(pageInput, 10)
      if (Number.isFinite(n) && n >= 1 && n <= totalPages) {
        onPageChange(n)
      } else {
        setPageInput(String(currentPage))
      }
    },
    [pageInput, totalPages, currentPage, onPageChange]
  )

  const zoomIn = useCallback(() => {
    onScaleChange(Math.min(MAX_SCALE, scale + SCALE_STEP))
  }, [scale, onScaleChange])

  const zoomOut = useCallback(() => {
    onScaleChange(Math.max(MIN_SCALE, scale - SCALE_STEP))
  }, [scale, onScaleChange])

  React.useEffect(() => {
    setPageInput(String(currentPage))
  }, [currentPage])

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '6px 12px',
        borderBottom: '1px solid #eee',
        background: '#fafafa',
        flexWrap: 'wrap'
      }}
    >
      <span style={{ fontSize: 13 }}>
        第 {currentPage} / {totalPages} 页
      </span>
      <button type="button" onClick={goPrev} disabled={currentPage <= 1} style={btnStyle}>
        上一页
      </button>
      <button type="button" onClick={goNext} disabled={currentPage >= totalPages} style={btnStyle}>
        下一页
      </button>
      <form onSubmit={handlePageSubmit} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <input
          type="number"
          min={1}
          max={totalPages}
          value={pageInput}
          onChange={(e) => setPageInput(e.target.value)}
          style={{ width: 48, padding: '2px 6px' }}
        />
        <button type="submit" style={btnStyle}>
          跳转
        </button>
      </form>
      <span style={{ marginLeft: 8, fontSize: 13 }}>缩放</span>
      <button type="button" onClick={zoomOut} disabled={scale <= MIN_SCALE} style={btnStyle}>
        −
      </button>
      <span style={{ minWidth: 48, textAlign: 'center', fontSize: 13 }}>{Math.round(scale * 100)}%</span>
      <button type="button" onClick={zoomIn} disabled={scale >= MAX_SCALE} style={btnStyle}>
        +
      </button>
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  padding: '4px 10px',
  cursor: 'pointer',
  border: '1px solid #ccc',
  borderRadius: 4,
  background: '#fff'
}
