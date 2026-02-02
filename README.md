# Essay Reading（桌面端 Stage0）

Electron + Vite + React + TypeScript，左 PDF 占位 + 右 NotesPanel 三态 + settings 持久化。

## 模板来源

工程为**手动搭建**，未使用 `create-electron-vite`（因需精确匹配 `app/main`、`app/renderer`、`shared` 目录）。技术栈与 [electron-vite](https://electron-vite.org/) + [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) 一致。

- **Electron**: 主进程 / preload / 渲染进程
- **Vite**: 构建（main / preload / renderer 三 target）
- **React 18 + TypeScript**

## 启动

```bash
npm install
npm run dev
```

若 Electron 下载超时，可设置镜像后重试：

```bash
# Windows PowerShell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
npm run dev
```

## 验收（Stage0）

1. **npm run dev** 能启动桌面窗口，终端无报错。
2. 点击顶部 **Ping** 按钮，界面显示 `{"ok":true}`。
3. `userData` 目录下存在 `app.db` 与 `settings.json`（路径见下）。
4. NotesPanel 三态（折叠 / 预览 / 宽屏）切换正常，拖拽改变宽度后重启，状态仍保持。

### userData 路径

- Windows: `%APPDATA%\essay-reading\`（即 `C:\Users\<你>\AppData\Roaming\essay-reading\`）
- 其下应有：`app.db`、`settings.json`

### 原生模块

`better-sqlite3` 需针对 Electron 的 Node 重新编译。已配置 `postinstall` 执行 `electron-rebuild -f -w better-sqlite3`。若首次安装后启动报 NODE_MODULE_VERSION 相关错误，可手动执行：

```bash
npx electron-rebuild -f -w better-sqlite3
```

## 已完成 Stage0 验收点

- [x] 工程骨架（app/main、app/renderer、shared）
- [x] preload 白名单 `window.api.*`，不暴露 ipcRenderer
- [x] IPC channels 注册齐，stub 返回 E_NOT_IMPLEMENTED 或空数组
- [x] SQLite + migrations（000_init.sql）+ schema_migrations
- [x] settings.json 持久化 + system.getSettings / setSettings
- [x] 主布局：左 PDF 占位 + 右 NotesPanel 三态 + 拖拽宽度
- [x] 统一 AppError 结构（code, message, detail?）

## Stub 接口（channel 名）

以下 channel 已注册，当前返回 `E_NOT_IMPLEMENTED` 或空数据：

- `paper.importPdf` / `paper.get` / `paper.markOpened`
- `annotation.create` / `annotation.listByPaperPage` / `annotation.delete`（Stage3 已实现）
- `note.create` / `note.update` / `note.get` / `note.listByPaper`
- `noteAnchor.create` / `noteAnchor.listByPaper`
- `ai.generateFromText` / `ai.generateFromImage`

---

## Stage 1：PDF 导入入库闭环

- **paper.importPdf(sourcePath)**：SHA-256 去重 → 复制到 `userData/library/papers/{paper_id}/original.pdf` → 写入 papers 表 → 返回 `{paper, duplicate}`。
- **paper.list({orderBy, limit, offset})**：从 DB 读取，支持 `orderBy: last_opened_at | created_at`，null 的 last_opened_at 排后面。
- **system.openFileDialog(options)**：主进程打开文件选择对话框，返回 `{canceled, path?, paths?}`。
- **paper.get(paperId)**：已实现，返回单篇 paper 详情。

### Stage 1 验收证据

1. **导入一份 PDF**：点击 “Import PDF” → 选择 .pdf 文件 → 终端应出现：
   - `[importPdf] copy ok: source= ... -> dest= .../library/papers/{paper_id}/original.pdf`
   - `[importPdf] DB insert ok: id= ... hash= ...`
2. **重复导入同一 PDF**：再次选择同一文件 → 终端出现 `[importPdf] duplicate, hash= ... existing id= ...`，且 papers 表不新增记录，UI 提示“该 PDF 已存在（重复）”。
3. **重启应用**：关闭应用后再次 `npm run dev`，左侧 Paper 列表仍显示已导入论文。
4. **库目录**：`%APPDATA%\essay-reading\library\papers\{paper_id}\original.pdf` 存在且为复制的 PDF。

### Stub 接口（Stage 1 后）

- `paper.markOpened` 仍为 stub
- annotation / note / noteAnchor / ai 全部仍为 stub

---

## Stage 2：pdf.js 阅读能力

- 点击 Library 中论文 → 打开真实 PDF 阅读器（pdf.js）。
- 支持：缩放（Ctrl+滚轮 / 工具栏 ±）、翻页（上一页/下一页/页码跳转）、滚动。
- 目录（Outline/TOC）：右侧 OutlinePanel，点击条目跳转对应页。
- 文内链接：当前页 Link 注解渲染为透明可点击层，点击跳转目标页。

### 新增文件列表（Stage 2）

| 路径 | 说明 |
|------|------|
| `app/main/protocol.ts` | 注册 `app-pdf://paper/{paperId}` 协议，映射到库目录 `original.pdf` |
| `app/renderer/features/pdf/pdfWorker.ts` | 配置 `GlobalWorkerOptions.workerSrc` |
| `app/renderer/features/pdf/PdfViewer.tsx` | 加载 PDF、渲染当前页 canvas、缩放、文内链接层 |
| `app/renderer/features/pdf/PdfToolbar.tsx` | 页码、上一页/下一页、页码跳转、缩放 ± |
| `app/renderer/features/pdf/OutlinePanel.tsx` | `getOutline()` 树形展示，点击跳转 |
| `app/renderer/public/pdf.worker.min.mjs` | worker 副本（从 `pdfjs-dist/build` 复制） |

### pdf.js worker 配置

- **方式**：使用 **public 目录**。将 `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` 复制到 `app/renderer/public/pdf.worker.min.mjs`。
- 在 `pdfWorker.ts` 中设置：`pdfjsLib.GlobalWorkerOptions.workerSrc = base + '/pdf.worker.min.mjs'`（`base` 为 `window.location.origin`）。
- 开发与构建时，Vite 都会把 public 下的文件挂到根路径，避免 worker 路径 404 或 hash 变化问题。

### 如何加载本地 PDF（库目录）

- **不**使用 `file://`。Renderer 无法直接访问 main 的 userData 路径。
- 使用 **自定义协议**：main 注册 `app-pdf`，`registerFileProtocol('app-pdf', ...)`，将 `app-pdf://paper/{paperId}` 映射到 `getPaperPdfPath(paperId)`（即 `userData/library/papers/{paperId}/original.pdf`）。
- Renderer 侧：`getDocument({ url: 'app-pdf://paper/' + paperId })`，由 main 按 paperId 提供对应 PDF 文件流。

### Stage 2 验收证据

1. 打开 3 篇不同 PDF：小文件（约 5 页）、中等（约 15 页）、带目录的会议论文。
2. 缩放 + 翻页正常（工具栏与 Ctrl+滚轮）。
3. Outline 可点击跳转到对应页。
4. 文内链接可点击跳转（有 Link 注解的 PDF）。
5. 终端无 pdf.js worker 相关错误。

### Stage 3：基础标注系统

- 标注 overlay、框选创建（高亮/下划线/框选）、归一化坐标 rect01、SQLite 持久化、翻页/缩放/重启回放、删除。
- **交付总结与验收步骤**：见 [docs/stage3.md](docs/stage3.md)。

### 已知限制

- **双栏/复杂版式**：未做坐标转换或选区，仅单页 canvas 渲染。
- **基于文字选区的高亮**：未做（留 Stage3.5）；当前为区域高亮。
- **大 PDF**：只渲染当前页，切换页时释放旧 canvas；大文件不崩溃即可，未做预加载等极致优化。
