import * as pdfjsLib from 'pdfjs-dist'

// Worker 使用 public 目录副本；在 worker 源码前注入 Uint8Array.prototype.toHex polyfill，
// 避免 Electron/Chromium 中 "a.toHex is not a function"（pdf.js 依赖 TC39 proposal）
const TOHEX_POLYFILL = `if (typeof Uint8Array !== 'undefined' && !Uint8Array.prototype.toHex) {
  Uint8Array.prototype.toHex = function toHex() {
    var result = ''; for (var i = 0, len = this.length; i < len; i++) {
      var h = this[i].toString(16); result += h.length === 1 ? '0' + h : h;
    } return result;
  };
}
`

let cachedWorkerUrl: string | null = null
let cachedWorkerBaseUrl: string | null = null

let workerReady: Promise<void> | null = null

function ensureWorkerWithPolyfill(): Promise<void> {
  const baseUrl =
    typeof window !== 'undefined' && window.location ? `${window.location.origin}/pdf.worker.min.mjs` : ''
  if (cachedWorkerUrl && cachedWorkerBaseUrl === baseUrl) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = cachedWorkerUrl
    return workerReady ?? Promise.resolve()
  }
  if (cachedWorkerBaseUrl != null && cachedWorkerBaseUrl !== baseUrl) {
    revokePatchedWorkerUrl()
    workerReady = null
  }

  if (workerReady) return workerReady
  workerReady = (async () => {
    try {
      const res = await fetch(baseUrl)
      if (!res.ok) throw new Error(`Worker fetch ${res.status}`)
      const workerScript = await res.text()
      const combined = TOHEX_POLYFILL + '\n' + workerScript
      const blob = new Blob([combined], { type: 'application/javascript' })
      const blobUrl = URL.createObjectURL(blob)
      cachedWorkerUrl = blobUrl
      cachedWorkerBaseUrl = baseUrl
      pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl
      console.log('[pdf-worker] using patched worker blob url')
    } catch (e) {
      console.warn('[pdf-worker] fetch failed, fallback to original worker url', e)
      pdfjsLib.GlobalWorkerOptions.workerSrc = baseUrl
    }
  })()
  return workerReady
}

/** 回收 patched worker 的 blob URL，避免泄漏；关闭窗口前调用 */
export function revokePatchedWorkerUrl(): void {
  if (cachedWorkerUrl) {
    URL.revokeObjectURL(cachedWorkerUrl)
    cachedWorkerUrl = null
    cachedWorkerBaseUrl = null
  }
}

// 先设默认，避免未 await 时完全不可用
if (typeof window !== 'undefined' && window.location) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.min.mjs`
}

export { pdfjsLib, ensureWorkerWithPolyfill }
