import React, { useEffect, useState, useCallback } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'

export interface OutlineNode {
  title: string
  bold: boolean
  italic: boolean
  dest: string | Array<unknown> | null
  url: string | null
  items?: OutlineNode[]
}

interface OutlinePanelProps {
  doc: PDFDocumentProxy | null
  currentPage: number
  onPageSelect: (pageNum: number) => void
}

async function resolveDestToPage(doc: PDFDocumentProxy, dest: string | Array<unknown> | null): Promise<number | null> {
  if (!dest) return null
  if (typeof dest === 'string') {
    const resolved = await doc.getDestination(dest)
    return resolved ? resolveDestArrayToPage(doc, resolved) : null
  }
  return resolveDestArrayToPage(doc, dest)
}

async function resolveDestArrayToPage(doc: PDFDocumentProxy, dest: Array<unknown>): Promise<number | null> {
  if (!dest || dest.length === 0) return null
  const first = dest[0]
  if (typeof first === 'number') {
    return Math.max(1, Math.floor(first) + 1)
  }
  if (first && typeof first === 'object' && 'num' in first) {
    const ref = first as { num: number; gen: number }
    const index = await doc.getPageIndex(ref)
    return index >= 0 ? index + 1 : null
  }
  return null
}

function OutlineItem({
  node,
  doc,
  onPageSelect,
  level = 0
}: {
  node: OutlineNode
  doc: PDFDocumentProxy
  onPageSelect: (pageNum: number) => void
  level?: number
}): React.ReactElement {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = Boolean(node.items && node.items.length > 0)

  const handleClick = useCallback(async () => {
    if (node.dest) {
      const page = await resolveDestToPage(doc, node.dest)
      if (page != null) onPageSelect(page)
      return
    }
    if (node.url) {
      try {
        const dest = await doc.getDestination(node.url)
        if (dest) {
          const page = await resolveDestArrayToPage(doc, dest)
          if (page != null) onPageSelect(page)
        }
      } catch {
        // ignore
      }
    }
  }, [doc, node.dest, node.url, onPageSelect])

  return (
    <div style={{ marginLeft: level * 12 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '4px 0',
          cursor: node.dest || node.url ? 'pointer' : 'default',
          fontSize: 13,
          fontWeight: node.bold ? 600 : 400,
          fontStyle: node.italic ? 'italic' : 'normal'
        }}
        onClick={handleClick}
      >
        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded((x) => !x)
            }}
            style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, fontSize: 12 }}
          >
            {expanded ? '▼' : '▶'}
          </button>
        )}
        <span style={{ flex: 1 }}>{node.title || '(无标题)'}</span>
      </div>
      {hasChildren && expanded && node.items && (
        <div>
          {node.items.map((child, i) => (
            <OutlineItem key={i} node={child} doc={doc} onPageSelect={onPageSelect} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

export function OutlinePanel({ doc, currentPage, onPageSelect }: OutlinePanelProps): React.ReactElement {
  const [outline, setOutline] = useState<OutlineNode[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!doc) {
      setOutline([])
      return
    }
    setLoading(true)
    doc
      .getOutline()
      .then((items) => {
        setOutline(items || [])
      })
      .catch(() => setOutline([]))
      .finally(() => setLoading(false))
  }, [doc])

  if (!doc) return <></>
  if (loading) {
    return (
      <div style={{ padding: 12, color: '#666', fontSize: 13 }}>加载目录…</div>
    )
  }
  if (outline.length === 0) {
    return (
      <div style={{ padding: 12, color: '#999', fontSize: 13 }}>无目录</div>
    )
  }

  return (
    <div style={{ padding: 8, overflow: 'auto', height: '100%' }}>
      <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 13 }}>目录</div>
      {outline.map((node, i) => (
        <OutlineItem key={i} node={node} doc={doc} onPageSelect={onPageSelect} />
      ))}
    </div>
  )
}
