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

const base = typeof window !== 'undefined' && window.location ? window.location.origin : ''
const workerUrl = `${base}/pdf.worker.min.mjs`

let workerReady: Promise<void> | null = null
function ensureWorkerWithPolyfill(): Promise<void> {
  if (workerReady) return workerReady
  workerReady = (async () => {
    try {
      const res = await fetch(workerUrl)
      if (!res.ok) throw new Error(`Worker fetch ${res.status}`)
      const workerScript = await res.text()
      const combined = TOHEX_POLYFILL + '\n' + workerScript
      const blob = new Blob([combined], { type: 'application/javascript' })
      const blobUrl = URL.createObjectURL(blob)
      pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl
    } catch (e) {
      console.warn('[pdfWorker] polyfill inject failed, using raw worker:', e)
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
    }
  })()
  return workerReady
}

// 先设默认，避免未 await 时完全不可用
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

export { pdfjsLib, ensureWorkerWithPolyfill }
