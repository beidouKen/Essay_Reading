import * as fs from 'fs'
import { protocol } from 'electron'
import { getPaperPdfPath } from './library/paths'

const APP_PDF_SCHEME = 'app-pdf'

/**
 * 注册 app-pdf://paper/{paperId} -> 库目录下的 original.pdf
 * Renderer 通过 getDocument({ url: `app-pdf://paper/${paperId}` }) 加载 PDF，不暴露真实路径。
 */
export function registerAppPdfProtocol(): void {
  protocol.registerFileProtocol(APP_PDF_SCHEME, (request, callback) => {
    try {
      const u = new URL(request.url)
      const host = u.host
      const pathname = u.pathname
      const paperIdFromPath = u.pathname.replace(/^\/+/, '')
      console.log('[app-pdf] url=', request.url, 'host=', host, 'pathname=', pathname, 'paperId=', paperIdFromPath)
    } catch (e) {
      console.log('[app-pdf] URL parse failed:', request.url, e)
      callback({ error: 400 })
      return
    }

    try {
      const url = new URL(request.url)
      const host = url.host
      const pathname = url.pathname
      // app-pdf://paper/<paperId> => host=paper, pathname=/<paperId>，从 pathname 取 paperId
      const paperId = host === 'paper' ? pathname.replace(/^\/+/, '').trim() : ''
      if (!paperId) {
        console.log('[app-pdf] paperId empty (host not paper or empty path)')
        callback({ error: 400 })
        return
      }
      const pdfPath = getPaperPdfPath(paperId)
      const exists = fs.existsSync(pdfPath)
      console.log('[app-pdf] pdfPath=', pdfPath, 'exists=', exists)
      if (!exists) {
        console.log('[app-pdf] pdf not found')
        callback({ error: 404 })
        return
      }
      callback({ path: pdfPath })
    } catch (e) {
      console.log('[app-pdf] exception stack:', e instanceof Error ? e.stack : e)
      callback({ error: 500 })
    }
  })
}

/** Renderer 使用的 PDF URL */
export function getPaperPdfUrl(paperId: string): string {
  return `${APP_PDF_SCHEME}://paper/${paperId}`
}
