import React, { useState, useEffect, useCallback, useRef } from 'react'
import type { Annotation, Rect01 } from '@shared/types'

/** rect01 转 px：归一化坐标 (0~1) 乘 viewport 宽高 */
function rect01ToPx(
  r: Rect01,
  viewportWidthPx: number,
  viewportHeightPx: number
): { left: number; top: number; width: number; height: number } {
  return {
    left: r.x * viewportWidthPx,
    top: r.y * viewportHeightPx,
    width: r.w * viewportWidthPx,
    height: r.h * viewportHeightPx
  }
}

/** px 转 rect01，并 clamp 到 0~1，w/h 最小 1/1000 */
function pxToRect01(
  left: number,
  top: number,
  width: number,
  height: number,
  viewportWidthPx: number,
  viewportHeightPx: number
): Rect01 {
  const x = Math.max(0, Math.min(1, left / viewportWidthPx))
  const y = Math.max(0, Math.min(1, top / viewportHeightPx))
  const w = Math.max(1 / 1000, Math.min(1, width / viewportWidthPx))
  const h = Math.max(1 / 1000, Math.min(1, height / viewportHeightPx))
  return { x, y, w, h }
}

const DEFAULT_COLORS: Record<string, string> = {
  highlight: '#FDE047',
  underline: '#3B82F6',
  rect: '#22C55E'
}

export interface AnnotationOverlayProps {
  paperId: string
  page: number
  viewportWidthPx: number
  viewportHeightPx: number
  scale?: number
  annotationMode: boolean
  annotationType: 'highlight' | 'underline' | 'rect'
  deleteMode: boolean
  onCreated: () => void
  debug?: boolean
}

export function AnnotationOverlay({
  paperId,
  page,
  viewportWidthPx,
  viewportHeightPx,
  scale = 1,
  annotationMode,
  annotationType,
  deleteMode,
  onCreated,
  debug = false
}: AnnotationOverlayProps): React.ReactElement {
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [dragging, setDragging] = useState<{ startX: number; startY: number; currentX: number; currentY: number } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const loadAnnotations = useCallback(() => {
    if (!paperId || page < 1) return
    window.api.annotation
      .listByPaperPage({ paper_id: paperId, page })
      .then((res) => {
        if (res && Array.isArray(res)) setAnnotations(res)
        else setAnnotations([])
      })
      .catch(() => setAnnotations([]))
  }, [paperId, page])

  useEffect(() => {
    loadAnnotations()
  }, [loadAnnotations])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!annotationMode || deleteMode) return
      if (e.button !== 0) return
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      setDragging({ startX: x, startY: y, currentX: x, currentY: y })
      setSelectedId(null)
    },
    [annotationMode, deleteMode]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!dragging) return
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      setDragging((d) => (d ? { ...d, currentX: x, currentY: y } : null))
    },
    [dragging]
  )

  const handleMouseUp = useCallback(() => {
    if (!dragging) return
    const { startX, startY, currentX, currentY } = dragging
    setDragging(null)
    const left = Math.min(startX, currentX)
    const top = Math.min(startY, currentY)
    const width = Math.abs(currentX - startX)
    const height = Math.abs(currentY - startY)
    if (width < 4 || height < 4) return
    const rect01 = pxToRect01(left, top, width, height, viewportWidthPx, viewportHeightPx)
    const rects_json = JSON.stringify([rect01])
    const color = DEFAULT_COLORS[annotationType] ?? '#FDE047'
    window.api.annotation
      .create({
        paper_id: paperId,
        page,
        type: annotationType,
        rects_json,
        color
      })
      .then((res) => {
        if (res && typeof res === 'object' && 'id' in res) {
          onCreated()
          loadAnnotations()
        }
      })
      .catch(() => {})
  }, [dragging, paperId, page, annotationType, viewportWidthPx, viewportHeightPx, onCreated, loadAnnotations])

  const handleDelete = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation()
      window.api.annotation.delete({ id }).then(() => {
        loadAnnotations()
        setSelectedId(null)
      })
    },
    [loadAnnotations]
  )

  const rubberBand =
    dragging &&
    (() => {
      const left = Math.min(dragging.startX, dragging.currentX)
      const top = Math.min(dragging.startY, dragging.currentY)
      const width = Math.abs(dragging.currentX - dragging.startX)
      const height = Math.abs(dragging.currentY - dragging.startY)
      if (width < 2 || height < 2) return null
      return { left, top, width, height }
    })()

  if (viewportWidthPx <= 0 || viewportHeightPx <= 0) return <></>

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: viewportWidthPx,
        height: viewportHeightPx,
        pointerEvents: annotationMode || deleteMode ? 'auto' : 'none',
        cursor: annotationMode && !deleteMode ? 'crosshair' : deleteMode ? 'pointer' : 'default'
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => setDragging(null)}
    >
      {annotations.map((ann) => {
        const color = ann.color ?? DEFAULT_COLORS[ann.type] ?? '#FDE047'
        const isHighlight = ann.type === 'highlight'
        const isUnderline = ann.type === 'underline'
        const isRect = ann.type === 'rect'
        const isSelected = selectedId === ann.id
        return (
          <React.Fragment key={ann.id}>
            {ann.rects.map((r, i) => {
              const px = rect01ToPx(r, viewportWidthPx, viewportHeightPx)
              return (
                <div
                  key={`${ann.id}-${i}`}
                  style={{
                    position: 'absolute',
                    left: px.left,
                    top: px.top,
                    width: px.width,
                    height: px.height,
                    backgroundColor: isHighlight ? color : 'transparent',
                    opacity: isHighlight ? 0.4 : 1,
                    borderBottom: isUnderline ? `3px solid ${color}` : 'none',
                    border: isRect ? `2px solid ${color}` : 'none',
                    boxSizing: 'border-box',
                    pointerEvents: 'auto',
                    cursor: deleteMode ? 'pointer' : 'default'
                  }}
                  onClick={(e) => {
                    if (deleteMode) {
                      setSelectedId(ann.id)
                      e.stopPropagation()
                    }
                  }}
                  role="img"
                  aria-label={`标注 ${ann.type}`}
                />
              )
            })}
            {deleteMode && isSelected && ann.rects[0] && (() => {
              const px = rect01ToPx(ann.rects[0], viewportWidthPx, viewportHeightPx)
              return (
                <button
                  type="button"
                  key={`${ann.id}-del`}
                  style={{
                    position: 'absolute',
                    left: px.left + px.width,
                    top: px.top,
                    transform: 'translate(-50%, -50%)',
                    padding: '2px 6px',
                    fontSize: 12,
                    background: '#ef4444',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                    zIndex: 10
                  }}
                  onClick={(ev) => handleDelete(ann.id, ev)}
                >
                  删除
                </button>
              )
            })()}
          </React.Fragment>
        )
      })}
      {rubberBand && (
        <div
          style={{
            position: 'absolute',
            left: rubberBand.left,
            top: rubberBand.top,
            width: rubberBand.width,
            height: rubberBand.height,
            border: '2px dashed #3B82F6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            pointerEvents: 'none'
          }}
        />
      )}
      {debug && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: 4,
            fontSize: 10,
            background: 'rgba(0,0,0,0.6)',
            color: '#fff'
          }}
        >
          viewport: {viewportWidthPx}×{viewportHeightPx} scale={scale} | rects: {annotations.length}
        </div>
      )}
    </div>
  )
}
