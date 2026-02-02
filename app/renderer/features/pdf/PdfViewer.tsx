import React, { useEffect, useRef, useState, useCallback } from 'react'
import { pdfjsLib, ensureWorkerWithPolyfill } from './pdfWorker'
import type { PDFDocumentProxy } from 'pdfjs-dist'

type RenderTaskLike = { cancel: () => void }

interface LinkOverlayRect {
  left: number
  top: number
  width: number
  height: number
  pageNum: number
}

async function resolveDestToPageNum(
  doc: PDFDocumentProxy,
  dest: string | Array<unknown> | null
): Promise<number | null> {
  if (!dest) return null
  if (typeof dest === 'string') {
    const arr = await doc.getDestination(dest)
    if (!arr || !Array.isArray(arr)) return null
    return resolveDestArrayToPageNum(doc, arr)
  }
  return resolveDestArrayToPageNum(doc, dest)
}

async function resolveDestArrayToPageNum(doc: PDFDocumentProxy, arr: Array<unknown>): Promise<number | null> {
  if (!arr.length) return null
  const first = arr[0]
  if (typeof first === 'number') return Math.max(1, Math.floor(first) + 1)
  if (first && typeof first === 'object' && 'num' in (first as object)) {
    const index = await doc.getPageIndex(first as { num: number; gen: number })
    return index >= 0 ? index + 1 : null
  }
  return null
}

const SCALE_STEP = 0.25
const MIN_SCALE = 0.5
const MAX_SCALE = 3

interface PdfViewerProps {
  /** app-pdf://paper/{paperId} 或 paperId（内部会拼 URL） */
  pdfUrl: string
  currentPage: number
  scale: number
  onPageChange: (page: number) => void
  onScaleChange: (scale: number) => void
  onDocLoad: (doc: PDFDocumentProxy) => void
  onTotalPages: (total: number) => void
  /** Stage3: 当前页 viewport 尺寸变化时回调（px） */
  onViewportSize?: (w: number, h: number) => void
  /** Stage3: 标注 overlay，与 canvas 同尺寸叠加 */
  renderAnnotationOverlay?: (viewport: { w: number; h: number }) => React.ReactNode
}

export function PdfViewer({
  pdfUrl,
  currentPage,
  scale,
  onPageChange,
  onScaleChange,
  onDocLoad,
  onTotalPages,
  onViewportSize,
  renderAnnotationOverlay
}: PdfViewerProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [linkRects, setLinkRects] = useState<LinkOverlayRect[]>([])
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number } | null>(null)
  const renderTaskRef = useRef<RenderTaskLike | null>(null)
  const loadingTaskRef = useRef<ReturnType<typeof pdfjsLib.getDocument> | null>(null)

  useEffect(() => {
    if (!pdfUrl) return
    setLoading(true)
    setError(null)
    let cancelled = false
    ensureWorkerWithPolyfill()
      .then(() => {
        if (cancelled) return
        const loadingTask = pdfjsLib.getDocument({ url: pdfUrl })
        loadingTaskRef.current = loadingTask
        return loadingTask.promise
      })
      .then((pdfDoc) => {
        if (cancelled || !pdfDoc) return
        setDoc(pdfDoc)
        onDocLoad(pdfDoc)
        onTotalPages(pdfDoc.numPages)
        setLoading(false)
      })
      .catch((e) => {
        if (!cancelled) {
          setError(String(e?.message ?? e))
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
      const task = loadingTaskRef.current
      loadingTaskRef.current = null
      task?.promise.then((d) => d.destroy()).catch(() => {})
    }
  }, [pdfUrl, onDocLoad, onTotalPages])

  useEffect(() => {
    if (!doc || !canvasRef.current || !containerRef.current) return
    const pageNum = Math.max(1, Math.min(currentPage, doc.numPages))
    if (pageNum !== currentPage) {
      onPageChange(pageNum)
      return
    }
    let cancelled = false
    doc
      .getPage(pageNum)
      .then((page) => {
        if (cancelled) return
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel()
          renderTaskRef.current = null
        }
        const canvas = canvasRef.current!
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const viewport = page.getViewport({ scale })
        canvas.width = viewport.width
        canvas.height = viewport.height
        setViewportSize({ w: viewport.width, h: viewport.height })
        onViewportSize?.(viewport.width, viewport.height)
        const task = page.render({
          canvasContext: ctx,
          viewport
        })
        renderTaskRef.current = task
        task.promise
          .then(() => {
            renderTaskRef.current = null
          })
          .catch(() => {
            renderTaskRef.current = null
          })
        page
          .getAnnotations({ intent: 'display' })
          .then((anns) => {
            if (cancelled || !doc) return
            const view = page.getViewport({ scale })
            return Promise.all(
              (anns || [])
                .filter((a: { subtype?: string; dest?: unknown }) => a.subtype === 'Link' && a.dest)
                .map(async (ann: { dest: string | Array<unknown>; rect?: number[] }) => {
                  const pageNum = await resolveDestToPageNum(doc, ann.dest)
                  if (pageNum == null || !ann.rect || ann.rect.length < 4) return null
                  const [x1, y1, x2, y2] = ann.rect
                  const tl = view.convertToViewport([x1, y2])
                  const br = view.convertToViewport([x2, y1])
                  return {
                    left: tl[0],
                    top: tl[1],
                    width: br[0] - tl[0],
                    height: br[1] - tl[1],
                    pageNum
                  }
                })
            ).then((resolved) => {
              if (!cancelled) setLinkRects((resolved.filter(Boolean) as LinkOverlayRect[]) || [])
            })
          })
          .catch(() => setLinkRects([]))
      })
      .catch(() => {})
    return () => {
      cancelled = true
      setLinkRects([])
      setViewportSize(null)
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel()
        renderTaskRef.current = null
      }
    }
  }, [doc, currentPage, scale, onPageChange])

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const delta = e.deltaY > 0 ? -SCALE_STEP : SCALE_STEP
      onScaleChange(Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale + delta)))
    },
    [scale, onScaleChange]
  )

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#666' }}>
        加载 PDF…
      </div>
    )
  }
  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#c00' }}>
        {error}
      </div>
    )
  }
  if (!doc) return <></>

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      style={{
        overflow: 'auto',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        padding: 16,
        boxSizing: 'border-box'
      }}
    >
      <div ref={wrapperRef} style={{ position: 'relative', display: 'inline-block' }}>
        <canvas ref={canvasRef} />
        {linkRects.length > 0 && viewportSize && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: viewportSize.w,
              height: viewportSize.h,
              pointerEvents: 'none'
            }}
          >
            {linkRects.map((r, i) => (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: r.left,
                  top: r.top,
                  width: r.width,
                  height: r.height,
                  pointerEvents: 'auto',
                  cursor: 'pointer'
                }}
                onClick={(e) => {
                  e.preventDefault()
                  onPageChange(r.pageNum)
                }}
                role="link"
                aria-label={`跳转到第 ${r.pageNum} 页`}
              />
            ))}
          </div>
        )}
        {viewportSize && renderAnnotationOverlay?.({ w: viewportSize.w, h: viewportSize.h })}
      </div>
    </div>
  )
}

export { MIN_SCALE, MAX_SCALE, SCALE_STEP }
