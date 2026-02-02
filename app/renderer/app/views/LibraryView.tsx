import React, { useState, useEffect, useCallback } from 'react'
import type { Paper } from '@shared/types'

function formatAddedAt(createdAt: string): string {
  const n = Number(createdAt)
  if (Number.isNaN(n)) return createdAt
  const d = new Date(n)
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

interface LibraryViewProps {
  onImportClick: () => void
  onPaperClick: (paperId: string) => void
  refreshTrigger?: number
}

export function LibraryView({ onImportClick, onPaperClick, refreshTrigger = 0 }: LibraryViewProps): React.ReactElement {
  const [papers, setPapers] = useState<Paper[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const loadPapers = useCallback(() => {
    setLoading(true)
    setError(null)
    window.api.paper
      .list({ orderBy: 'last_opened_at', limit: 100, offset: 0 })
      .then((res) => {
        if (res && Array.isArray(res)) {
          setPapers(res)
        } else if (res && typeof res === 'object' && 'code' in res) {
          setError((res as { message: string }).message)
        }
      })
      .catch((err) => setError(String(err)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadPapers()
  }, [loadPapers, refreshTrigger])

  const handleImport = useCallback(() => {
    setImporting(true)
    window.api.system.openFileDialog({ filters: [{ name: 'PDF', extensions: ['pdf'] }], properties: ['openFile'] }).then((res) => {
      if (!res || 'code' in res) {
        setImporting(false)
        if (res && 'message' in res) alert((res as { message: string }).message)
        return
      }
      if (res.canceled || !res.path) {
        setImporting(false)
        return
      }
      window.api.paper.importPdf(res.path).then((importRes) => {
        setImporting(false)
        if (importRes && typeof importRes === 'object' && 'code' in importRes) {
          alert((importRes as { message: string }).message)
          return
        }
        const result = importRes as { paper: Paper; duplicate: boolean }
        if (result.duplicate) {
          alert('该 PDF 已存在（重复），未重复导入。')
        }
        loadPapers()
      })
    })
  }, [loadPapers])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ padding: 12, borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={handleImport}
          disabled={importing}
          style={{
            padding: '6px 12px',
            cursor: importing ? 'wait' : 'pointer',
            background: '#1a73e8',
            color: '#fff',
            border: 'none',
            borderRadius: 4
          }}
        >
          {importing ? '导入中…' : 'Import PDF'}
        </button>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 12 }}>
        {loading && <div style={{ color: '#666' }}>加载中…</div>}
        {error && <div style={{ color: '#c00' }}>{error}</div>}
        {!loading && !error && papers.length === 0 && (
          <div style={{ color: '#999' }}>暂无论文，点击 “Import PDF” 导入。</div>
        )}
        {!loading && !error && papers.length > 0 && (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {papers.map((paper) => (
              <PaperListItem key={paper.id} paper={paper} onSelect={() => onPaperClick(paper.id)} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function PaperListItem({
  paper,
  onSelect
}: {
  paper: Paper
  onSelect: () => void
}): React.ReactElement {
  const [showPath, setShowPath] = useState(false)
  return (
    <li
      style={{
        border: '1px solid #eee',
        borderRadius: 6,
        marginBottom: 8,
        padding: 10,
        cursor: 'pointer',
        background: '#fff'
      }}
      onClick={onSelect}
    >
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{paper.title}</div>
      <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
        added_at: {formatAddedAt(paper.createdAt)}
      </div>
      <div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setShowPath((s) => !s)
          }}
          style={{
            fontSize: 12,
            padding: '2px 6px',
            border: 'none',
            background: 'transparent',
            color: '#1a73e8',
            cursor: 'pointer'
          }}
        >
          {showPath ? '收起路径' : '显示 file_path'}
        </button>
        {showPath && (
          <div style={{ fontSize: 11, color: '#888', wordBreak: 'break-all', marginTop: 4 }}>{paper.filePath}</div>
        )}
      </div>
    </li>
  )
}
