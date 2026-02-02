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
- `annotation.create` / `annotation.listByPaper` / `annotation.delete`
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
