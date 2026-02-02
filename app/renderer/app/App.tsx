import React, { useState, useCallback } from 'react'
import { MainLayout } from './layout/MainLayout'
import { LibraryView } from './views/LibraryView'
import { ReaderView } from './views/ReaderView'

const api = (typeof window !== 'undefined' ? (window as any).api : undefined) as Window['api'] | undefined

export function App(): React.ReactElement {
  if (!api) {
    return (
      <div style={{ padding: 16 }}>
        Preload not loaded: window.api is undefined
      </div>
    )
  }

  const [pingResult, setPingResult] = useState<string | null>(null)
  const [view, setView] = useState<'library' | 'reader'>('library')
  const [currentPaperId, setCurrentPaperId] = useState<string | null>(null)
  const [libraryRefreshTrigger, setLibraryRefreshTrigger] = useState(0)

  const handlePing = (): void => {
    api.system.ping().then(
      (res) => setPingResult(JSON.stringify(res)),
      (err) => setPingResult(`Error: ${String(err)}`)
    )
  }

  const handlePaperClick = useCallback((paperId: string) => {
    setCurrentPaperId(paperId)
    setView('reader')
  }, [])

  const handleBackToLibrary = useCallback(() => {
    setCurrentPaperId(null)
    setView('library')
    setLibraryRefreshTrigger((t) => t + 1)
  }, [])

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          padding: '6px 12px',
          borderBottom: '1px solid #ddd',
          background: '#fafafa',
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}
      >
        <button
          type="button"
          onClick={handlePing}
          style={{
            padding: '4px 10px',
            cursor: 'pointer',
            background: '#1a73e8',
            color: '#fff',
            border: 'none',
            borderRadius: 4
          }}
        >
          Ping
        </button>
        {pingResult != null && (
          <span style={{ fontSize: 13, color: '#333' }} title={pingResult}>
            {pingResult}
          </span>
        )}
        <span style={{ marginLeft: 8, fontSize: 13, color: '#666' }}>
          {view === 'library' ? 'Library' : 'Reader'}
        </span>
      </header>
      <main style={{ flex: 1, minHeight: 0 }}>
        <MainLayout
          leftContent={
            view === 'library' ? (
              <LibraryView
                onImportClick={() => {}}
                onPaperClick={handlePaperClick}
                refreshTrigger={libraryRefreshTrigger}
              />
            ) : currentPaperId ? (
              <ReaderView paperId={currentPaperId} onBack={handleBackToLibrary} />
            ) : (
              <LibraryView
                onImportClick={() => {}}
                onPaperClick={handlePaperClick}
                refreshTrigger={libraryRefreshTrigger}
              />
            )
          }
        />
      </main>
    </div>
  )
}
