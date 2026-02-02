import * as fs from 'fs'
import { protocol } from 'electron'
import { getPaperPdfPath } from './library/paths'

const APP_PDF_SCHEME = 'app-pdf'

/**
 * 注册 app-pdf://paper/{paperId} 流式协议 -> 库目录下的 original.pdf
 * Renderer 通过 getDocument({ url: `app-pdf://paper/${paperId}` }) 加载 PDF。
 */
export function registerAppPdfProtocol(): void {
  protocol.registerStreamProtocol(APP_PDF_SCHEME, (request, callback) => {
    const range = request.headers?.Range || request.headers?.range
    if (range) console.log('[app-pdf] range:', range)

    let paperId: string
    try {
      const url = new URL(request.url)
      if (url.host !== 'paper') {
        console.log('[app-pdf] paperId= invalid host exists=false status=400')
        callback({ statusCode: 400 })
        return
      }
      paperId = url.pathname.replace(/^\/+/, '').trim()
      if (!paperId) {
        console.log('[app-pdf] paperId= empty exists=false status=400')
        callback({ statusCode: 400 })
        return
      }
    } catch (e) {
      console.log('[app-pdf] paperId= parse failed exists=false status=400', e)
      callback({ statusCode: 400 })
      return
    }

    try {
      const pdfPath = getPaperPdfPath(paperId)
      const exists = fs.existsSync(pdfPath)
      if (!exists) {
        console.log(`[app-pdf] paperId=${paperId} exists=false status=404`)
        callback({ statusCode: 404 })
        return
      }
      console.log(`[app-pdf] paperId=${paperId} exists=true status=200`)
      callback({
        statusCode: 200,
        headers: { 'Content-Type': 'application/pdf', 'Accept-Ranges': 'bytes' },
        data: fs.createReadStream(pdfPath)
      })
    } catch (e) {
      console.log(`[app-pdf] paperId=${paperId} exists=? status=500`, e instanceof Error ? e.stack : e)
      callback({ statusCode: 500 })
    }
  })
}

/** Renderer 使用的 PDF URL */
export function getPaperPdfUrl(paperId: string): string {
  return `${APP_PDF_SCHEME}://paper/${paperId}`
}
