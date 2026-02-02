import React, { useState, useEffect, useCallback } from 'react'
import { PdfViewer } from '../../features/pdf/PdfViewer'
import { PdfToolbar } from '../../features/pdf/PdfToolbar'
import { OutlinePanel } from '../../features/pdf/OutlinePanel'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { Paper } from '@shared/types'

const PDF_BASE = 'app-pdf://paper/'

interface ReaderViewProps {
  paperId: string
  onBack: () => void
}

const isDev = typeof import.meta !== 'undefined' && (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true

export function ReaderView({ paperId, onBack }: ReaderViewProps): React.ReactElement {
  const [paper, setPaper] = useState<Paper | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [scale, setScale] = useState(1.0)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [debugResolveResult, setDebugResolveResult] = useState<string | null>(null)

  useEffect(() => {
    if (!paperId) return
    setLoadError(null)
    window.api.paper
      .get(paperId)
      .then((res) => {
        if (res && typeof res === 'object' && 'code' in res && 'message' in res) {
          setLoadError(String((res as { message: string }).message))
          return
        }
        setPaper(res as Paper)
      })
      .catch((e) => setLoadError(String(e)))
  }, [paperId])

  const pdfUrl = paperId ? `${PDF_BASE}${paperId}` : ''

  const handleDocLoad = useCallback((doc: PDFDocumentProxy) => {
    setPdfDoc(doc)
  }, [])

  if (loadError) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ padding: 8, borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" onClick={onBack} style={backBtnStyle}>
            返回 Library
          </button>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c00' }}>
          {loadError}
        </div>
      </div>
    )
  }

  if (!paper) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ padding: 8, borderBottom: '1px solid #eee' }}>
          <button type="button" onClick={onBack} style={backBtnStyle}>
            返回 Library
          </button>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
          加载论文信息…
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: 8, borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" onClick={onBack} style={backBtnStyle}>
          返回 Library
        </button>
        <span style={{ fontSize: 13, color: '#666' }}>{paper.title}</span>
        {isDev && (
          <button
            type="button"
            style={{ ...backBtnStyle, marginLeft: 'auto' }}
            onClick={() => {
              window.api.system.debugResolvePaperPdfPath({ paper_id: paperId }).then((res: { paper_id: string; pdfPath: string; exists: boolean }) => {
                const json = JSON.stringify(res, null, 2)
                console.log('[debugResolvePaperPdfPath]', json)
                setDebugResolveResult(json)
              })
            }}
          >
            调试解析 PDF 路径
          </button>
        )}
      </div>
      {isDev && debugResolveResult && (
        <pre style={{ margin: 8, padding: 8, background: '#f5f5f5', fontSize: 12, overflow: 'auto' }}>
          {debugResolveResult}
        </pre>
      )}
      <PdfToolbar
        currentPage={currentPage}
        totalPages={totalPages}
        scale={scale}
        onPageChange={setCurrentPage}
        onScaleChange={setScale}
      />
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <PdfViewer
            pdfUrl={pdfUrl}
            currentPage={currentPage}
            scale={scale}
            onPageChange={setCurrentPage}
            onScaleChange={setScale}
            onDocLoad={handleDocLoad}
            onTotalPages={setTotalPages}
          />
        </div>
        <div style={{ width: 220, borderLeft: '1px solid #eee', overflow: 'hidden', flexShrink: 0 }}>
          <OutlinePanel doc={pdfDoc} currentPage={currentPage} onPageSelect={setCurrentPage} />
        </div>
      </div>
    </div>
  )
}

const backBtnStyle: React.CSSProperties = {
  padding: '4px 10px',
  cursor: 'pointer',
  background: '#e8e8e8',
  border: 'none',
  borderRadius: 4
}
