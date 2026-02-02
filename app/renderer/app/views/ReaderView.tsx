import React from 'react'

interface ReaderViewProps {
  paperId: string
  onBack: () => void
}

export function ReaderView({ paperId, onBack }: ReaderViewProps): React.ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: 8, borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={onBack}
          style={{
            padding: '4px 10px',
            cursor: 'pointer',
            background: '#e8e8e8',
            border: 'none',
            borderRadius: 4
          }}
        >
          返回 Library
        </button>
        <span style={{ fontSize: 13, color: '#666' }}>paperId: {paperId}</span>
      </div>
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f0f0f0',
          color: '#666',
          fontSize: 18
        }}
      >
        PDF Viewer Placeholder（Stage2 接 pdf.js）
      </div>
    </div>
  )
}
