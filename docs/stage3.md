# Stage 3 交付总结：基础标注系统

## 1. 新增/修改文件列表

### 新增
- `app/main/db/migrations/002_annotations.sql` — annotations 表迁移（DROP + CREATE）
- `app/renderer/features/annotations/AnnotationOverlay.tsx` — 标注 overlay 组件（框选创建、rect01↔px、删除）
- `docs/stage3.md` — 本交付说明

### 修改
- `app/main/db/repos/annotationRepo.ts` — 实现 create / listByPaperPage / deleteById
- `app/main/util/errors.ts` — 新增 E_BAD_REQUEST
- `app/main/ipc/channels.ts` — 将 `annotation.listByPaper` 改为 `annotation.listByPaperPage`
- `app/main/ipc/handlers/annotation.ts` — 实现 create/listByPaperPage/delete，入参与 rect 范围校验
- `app/main/preload.ts` — annotation.create / listByPaperPage / delete 白名单与 payload 类型
- `shared/types.ts` — AnnotationType、Rect01、Annotation（page、rects、createdAt）
- `app/renderer/app/shared/api.ts` — ApiAnnotation 使用 listByPaperPage 与类型
- `app/renderer/features/pdf/PdfViewer.tsx` — onViewportSize、renderAnnotationOverlay 槽
- `app/renderer/app/views/ReaderView.tsx` — 标注工具栏（模式/类型/删除/debug）、集成 AnnotationOverlay
- `tsconfig.json` — 移除 references（避免 TS6310）

## 2. DB schema（annotations 表）

| 字段        | 类型    | 说明 |
|-------------|---------|------|
| id          | TEXT PK | UUID |
| paper_id    | TEXT    | 论文 ID，NOT NULL |
| page        | INTEGER | 页码（从 1 开始），NOT NULL |
| type        | TEXT    | "highlight" \| "underline" \| "rect"，NOT NULL |
| rects_json  | TEXT    | JSON 数组：`[{x,y,w,h}]`，均为 0~1 归一化，NOT NULL |
| color       | TEXT    | 可选，如 "#FDE047" 或 "yellow" |
| created_at  | INTEGER | Unix 毫秒时间戳，NOT NULL |

索引：`(paper_id, page)` — `idx_annotations_paper_page`。

## 3. 坐标体系说明（rect01 与 px 换算）

- **存储**：使用归一化坐标 rect01，相对当前页「内容区域」= pdf.js 当前页 viewport 的宽高为 1×1。
  - `x, y ∈ [0, 1]`：左上角相对 viewport 的比例。
  - `w, h ∈ (0, 1]`：宽高相对 viewport 的比例。
- **换算公式**（viewport 宽高为 `Wpx`, `Hpx`）：
  - **rect01 → px**：  
    `left = x * Wpx`，`top = y * Hpx`，`width = w * Wpx`，`height = h * Hpx`
  - **px → rect01**：  
    `x = left / Wpx`，`y = top / Hpx`，`w = width / Wpx`，`h = height / Hpx`  
    （实现中会 clamp 到 [0,1]，w/h 最小 1/1000）
- **缩放/翻页**：DB 只存 rect01；缩放时仅改 `Wpx/Hpx` 重算 px 显示，不写回 DB。翻页后按当前页的 viewport 尺寸取该页标注并换算显示。

## 4. Stage3 验收步骤与结果

### 4.1 最小闭环验收

1. **打开任意 paper**  
   - 从 Library 进入 Reader，确认 PDF 能正常打开。

2. **打开标注模式**  
   - 勾选「标注模式」，工具栏出现类型：高亮 / 下划线 / 框选，以及「删除」。

3. **第 1 页创建 3 个标注**  
   - 类型选「高亮」→ 在页面上拖拽框选 → 松开后应创建半透明黄色区域。  
   - 类型选「下划线」→ 拖拽一条横条 → 创建蓝色下划线（3px 线）。  
   - 类型选「框选」→ 拖拽矩形 → 创建绿色描边矩形。  
   - 证据：main 终端有 `[annotation.create]` 日志；DB 中 `annotations` 表有对应记录。

4. **翻页再翻回**  
   - 切到第 2 页再回到第 1 页，第 1 页的 3 个标注应仍正确显示（从 DB 回放）。

5. **Ctrl+滚轮缩放**  
   - 缩放后标注位置与尺寸应随页面缩放保持与内容对齐（仅改 px 换算，不改 DB）。

6. **重启应用**  
   - 关闭应用再打开同一 paper，第 1 页标注仍在（从 SQLite 读出）。

7. **删除其中一个标注**  
   - 打开「删除」，点选某个标注，点「删除」按钮；列表刷新后该标注消失，重启后仍消失。  
   - 证据：main 终端有 `[annotation.delete]` 日志；DB 中对应行被删除。

### 4.2 证据输出

- **main 终端日志**：create / listByPaperPage / delete 的关键日志各至少 1 条（见 4.1 步骤 3、7 及翻页时的 listByPaperPage）。
- **DB**：`annotations` 表中至少有 2 条记录（可用 sqlite3 查询，见下）。
- **缩放对齐**：按 4.1 步骤 5 操作后，标注与 PDF 内容在缩放前后保持对齐（文字描述即可）。

### 4.3 查询 DB 示例（证据）

```bash
# 进入 Electron userData 下的 app.db（路径见 app/main/db/index.ts getDbPath()）
# Windows 示例：%APPDATA%\essay-reading\app.db 或项目配置的 productName 目录

sqlite3 app.db "SELECT id, paper_id, page, type, rects_json, created_at FROM annotations LIMIT 10;"
```

### 4.4 Debug 显示（可选）

- 在 ReaderView 标注工具栏勾选「debug」（仅 dev）后，overlay 底部会显示：viewport 宽高、scale、当前页标注数量，便于核对坐标与换算。

---

## 5. 不做事项（本阶段明确不做）

- 不做基于文字选区的高亮（留 Stage3.5）。
- 不做跨页/跨栏选区。
- 不做笔记系统与 AI。
- 不写回原 PDF（导出留 Stage4）。
