import { BrowserWindow, app, ipcMain, dialog } from "electron";
import { join, basename } from "path";
import { existsSync, readdirSync, readFileSync, writeFileSync, createReadStream, mkdirSync, copyFileSync } from "fs";
import Database from "better-sqlite3";
import { createHash, randomUUID } from "crypto";
import __cjs_mod__ from "node:module";
const __filename = import.meta.filename;
const __dirname = import.meta.dirname;
const require2 = __cjs_mod__.createRequire(import.meta.url);
const isDev = process.env.NODE_ENV === "development" || !process.env.NODE_ENV;
function getPreloadPath() {
  const preloadInMain = join(__dirname, "preload.js");
  const preloadMjsInMain = join(__dirname, "preload.mjs");
  const preloadInPreloadDir = join(__dirname, "../preload/preload.mjs");
  if (existsSync(preloadInMain)) return preloadInMain;
  if (existsSync(preloadMjsInMain)) return preloadMjsInMain;
  if (existsSync(preloadInPreloadDir)) return preloadInPreloadDir;
  return preloadInMain;
}
function createMainWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: getPreloadPath(),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  if (isDev) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL ?? "http://localhost:5173");
    win.webContents.openDevTools();
  } else {
    win.loadFile(join(__dirname, "../renderer/index.html"));
  }
  return win;
}
function getMigrationsDir() {
  const fromApp = join(app.getAppPath(), "app", "main", "db", "migrations");
  if (existsSync(fromApp)) return fromApp;
  return join(__dirname, "migrations");
}
function getDbPath() {
  return join(app.getPath("userData"), "app.db");
}
let db = null;
function getDb() {
  if (!db) {
    const path = getDbPath();
    db = new Database(path);
    runMigrations(db);
  }
  return db;
}
function runMigrations(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );
  `);
  const migrationsDir = getMigrationsDir();
  const applied = new Set(
    database.prepare("SELECT name FROM schema_migrations").all().map((r) => r.name)
  );
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const name = file;
    if (applied.has(name)) continue;
    const sql = readFileSync(join(migrationsDir, file), "utf-8");
    database.exec(sql);
    database.prepare("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)").run(name, Date.now());
  }
}
function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
const CHANNELS = {
  // system
  "system.ping": "system.ping",
  "system.getSettings": "system.getSettings",
  "system.setSettings": "system.setSettings",
  "system.openFileDialog": "system.openFileDialog",
  // paper
  "paper.list": "paper.list",
  "paper.importPdf": "paper.importPdf",
  "paper.get": "paper.get",
  "paper.markOpened": "paper.markOpened",
  // annotation
  "annotation.create": "annotation.create",
  "annotation.listByPaper": "annotation.listByPaper",
  "annotation.delete": "annotation.delete",
  // note
  "note.create": "note.create",
  "note.update": "note.update",
  "note.get": "note.get",
  "note.listByPaper": "note.listByPaper",
  // noteAnchor
  "noteAnchor.create": "noteAnchor.create",
  "noteAnchor.listByPaper": "noteAnchor.listByPaper",
  // ai (Stage5 stub)
  "ai.generateFromText": "ai.generateFromText",
  "ai.generateFromImage": "ai.generateFromImage"
};
const DEFAULT_SETTINGS = {
  notesPanel: {
    mode: "peek",
    width: 360
  }
};
function getSettingsPath(userDataPath2) {
  return join(userDataPath2, "settings.json");
}
function loadSettings(userDataPath2) {
  const path = getSettingsPath(userDataPath2);
  if (!existsSync(path)) {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    const raw = readFileSync(path, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      notesPanel: {
        mode: parsed.notesPanel?.mode ?? DEFAULT_SETTINGS.notesPanel.mode,
        width: typeof parsed.notesPanel?.width === "number" ? parsed.notesPanel.width : DEFAULT_SETTINGS.notesPanel.width
      }
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
function saveSettings(userDataPath2, partial) {
  const current = loadSettings(userDataPath2);
  const next = {
    notesPanel: {
      mode: partial.notesPanel?.mode ?? current.notesPanel.mode,
      width: typeof partial.notesPanel?.width === "number" ? partial.notesPanel.width : current.notesPanel.width
    }
  };
  const path = getSettingsPath(userDataPath2);
  writeFileSync(path, JSON.stringify(next, null, 2), "utf-8");
  return next;
}
let userDataPath = "";
function setUserDataPath(path) {
  userDataPath = path;
}
function registerSystemHandlers() {
  ipcMain.handle(CHANNELS["system.ping"], async () => {
    return { ok: true };
  });
  ipcMain.handle(
    CHANNELS["system.openFileDialog"],
    async (_event, options) => {
      try {
        const defaultFilters = [{ name: "PDF", extensions: ["pdf"] }];
        const defaultProperties = ["openFile"];
        const result = await dialog.showOpenDialog({
          filters: options?.filters ?? defaultFilters,
          properties: options?.properties ?? defaultProperties
        });
        if (result.canceled) {
          return { canceled: true };
        }
        const paths = result.filePaths;
        if (paths.length === 0) return { canceled: true };
        return { canceled: false, path: paths[0], paths };
      } catch (e) {
        return { code: "E_DIALOG", message: String(e), detail: e };
      }
    }
  );
  ipcMain.handle(CHANNELS["system.getSettings"], async () => {
    try {
      return loadSettings(userDataPath);
    } catch (e) {
      return { code: "E_SETTINGS", message: String(e), detail: e };
    }
  });
  ipcMain.handle(
    CHANNELS["system.setSettings"],
    async (_event, partial) => {
      try {
        return saveSettings(userDataPath, partial);
      } catch (e) {
        return { code: "E_SETTINGS", message: String(e), detail: e };
      }
    }
  );
}
const E_NOT_IMPLEMENTED = "E_NOT_IMPLEMENTED";
const E_IMPORT_FAILED = "E_IMPORT_FAILED";
const E_HASH_FAILED = "E_HASH_FAILED";
const E_DB = "E_DB";
function createNotImplementedError(message = "Not implemented") {
  return { code: E_NOT_IMPLEMENTED, message, detail: void 0 };
}
function createAppError(code, message, detail) {
  return { code, message, detail };
}
function isAppError(err) {
  return typeof err === "object" && err !== null && "code" in err && "message" in err && typeof err.code === "string" && typeof err.message === "string";
}
function getUserDataDir() {
  return app.getPath("userData");
}
function getLibraryRoot() {
  return join(getUserDataDir(), "library");
}
function getPaperDir(paperId) {
  return join(getLibraryRoot(), "papers", paperId);
}
function getPaperPdfPath(paperId) {
  return join(getPaperDir(paperId), "original.pdf");
}
async function sha256File(filePath) {
  const hash = createHash("sha256");
  const stream = createReadStream(filePath);
  for await (const chunk of stream) hash.update(chunk);
  return hash.digest("hex");
}
function rowToPaper(row) {
  return {
    id: row.id,
    filePath: row.file_path,
    title: row.title,
    hash: row.hash,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    lastOpenedAt: row.last_opened_at != null ? String(row.last_opened_at) : void 0
  };
}
function insert(paper) {
  const db2 = getDb();
  db2.prepare(
    `INSERT INTO papers (id, file_path, title, hash, created_at, updated_at, last_opened_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    paper.id,
    paper.filePath,
    paper.title,
    paper.hash,
    Number(paper.createdAt),
    Number(paper.updatedAt),
    paper.lastOpenedAt != null ? Number(paper.lastOpenedAt) : null
  );
  return paper;
}
function getByHash(fileHash) {
  const db2 = getDb();
  const row = db2.prepare(
    "SELECT id, file_path, title, hash, created_at, updated_at, last_opened_at FROM papers WHERE hash = ?"
  ).get(fileHash);
  if (!row) return null;
  return rowToPaper(row);
}
function getById(paperId) {
  const db2 = getDb();
  const row = db2.prepare(
    "SELECT id, file_path, title, hash, created_at, updated_at, last_opened_at FROM papers WHERE id = ?"
  ).get(paperId);
  if (!row) return null;
  return rowToPaper(row);
}
function list(options = {}) {
  const { orderBy = "last_opened_at", limit = 100, offset = 0 } = options;
  const db2 = getDb();
  const orderClause = orderBy === "last_opened_at" ? "ORDER BY last_opened_at IS NULL, last_opened_at DESC" : "ORDER BY created_at DESC";
  const rows = db2.prepare(
    `SELECT id, file_path, title, hash, created_at, updated_at, last_opened_at
       FROM papers ${orderClause} LIMIT ? OFFSET ?`
  ).all(limit, offset);
  return rows.map(rowToPaper);
}
async function importPdf(sourcePath) {
  if (!sourcePath || typeof sourcePath !== "string" || sourcePath.trim() === "") {
    throw createAppError(E_IMPORT_FAILED, "sourcePath is required");
  }
  const path = sourcePath.trim();
  if (!existsSync(path)) {
    throw createAppError(E_IMPORT_FAILED, "File does not exist");
  }
  const ext = path.toLowerCase().slice(path.lastIndexOf("."));
  if (ext !== ".pdf") {
    throw createAppError(E_IMPORT_FAILED, "Only .pdf files are supported");
  }
  let hash;
  try {
    hash = await sha256File(path);
  } catch (e) {
    throw createAppError(E_HASH_FAILED, `Hash failed: ${String(e)}`, e);
  }
  const existing = getByHash(hash);
  if (existing) {
    console.log("[importPdf] duplicate, hash=", hash, "existing id=", existing.id);
    return { paper: existing, duplicate: true };
  }
  const paperId = randomUUID();
  const now = Date.now();
  const paperDir = getPaperDir(paperId);
  const destPath = getPaperPdfPath(paperId);
  try {
    mkdirSync(paperDir, { recursive: true });
    copyFileSync(path, destPath);
    console.log("[importPdf] copy ok: source=", path, "-> dest=", destPath);
  } catch (e) {
    throw createAppError(E_IMPORT_FAILED, `Copy failed: ${String(e)}`, e);
  }
  const paper = {
    id: paperId,
    filePath: destPath,
    title: basename(path),
    hash,
    createdAt: String(now),
    updatedAt: String(now),
    lastOpenedAt: void 0
  };
  try {
    insert(paper);
    console.log("[importPdf] DB insert ok: id=", paperId, "hash=", hash);
  } catch (e) {
    throw createAppError(E_DB, `DB insert failed: ${String(e)}`, e);
  }
  return { paper, duplicate: false };
}
function registerPaperHandlers() {
  ipcMain.handle(CHANNELS["paper.importPdf"], async (_event, sourcePath) => {
    if (sourcePath == null || typeof sourcePath !== "string") {
      return createAppError("E_VALIDATION", "sourcePath is required");
    }
    const path = String(sourcePath).trim();
    if (!path) {
      return createAppError("E_VALIDATION", "sourcePath is required");
    }
    try {
      const result = await importPdf(path);
      return result;
    } catch (e) {
      if (isAppError(e)) return e;
      return createAppError("E_IMPORT_FAILED", String(e), e);
    }
  });
  ipcMain.handle(
    CHANNELS["paper.list"],
    async (_event, options) => {
      try {
        const listResult = list({
          orderBy: options?.orderBy ?? "last_opened_at",
          limit: options?.limit ?? 100,
          offset: options?.offset ?? 0
        });
        return listResult;
      } catch (e) {
        return createAppError("E_DB", String(e), e);
      }
    }
  );
  ipcMain.handle(CHANNELS["paper.get"], async (_event, paperId) => {
    if (paperId == null || typeof paperId !== "string") {
      return createAppError("E_VALIDATION", "paperId is required");
    }
    try {
      const paper = getById(String(paperId));
      if (!paper) return createAppError("E_NOT_FOUND", "Paper not found");
      return paper;
    } catch (e) {
      return createAppError("E_DB", String(e), e);
    }
  });
  ipcMain.handle(CHANNELS["paper.markOpened"], async () => {
    return createNotImplementedError("paper.markOpened");
  });
}
function registerAnnotationHandlers() {
  ipcMain.handle(CHANNELS["annotation.create"], async () => createNotImplementedError("annotation.create"));
  ipcMain.handle(CHANNELS["annotation.listByPaper"], async () => createNotImplementedError("annotation.listByPaper"));
  ipcMain.handle(CHANNELS["annotation.delete"], async () => createNotImplementedError("annotation.delete"));
}
function registerNoteHandlers() {
  ipcMain.handle(CHANNELS["note.create"], async () => createNotImplementedError("note.create"));
  ipcMain.handle(CHANNELS["note.update"], async () => createNotImplementedError("note.update"));
  ipcMain.handle(CHANNELS["note.get"], async () => createNotImplementedError("note.get"));
  ipcMain.handle(CHANNELS["note.listByPaper"], async () => createNotImplementedError("note.listByPaper"));
  ipcMain.handle(CHANNELS["noteAnchor.create"], async () => createNotImplementedError("noteAnchor.create"));
  ipcMain.handle(CHANNELS["noteAnchor.listByPaper"], async () => createNotImplementedError("noteAnchor.listByPaper"));
}
function registerAiHandlers() {
  ipcMain.handle(
    CHANNELS["ai.generateFromText"],
    async () => createNotImplementedError("ai.generateFromText (Stage5)")
  );
  ipcMain.handle(
    CHANNELS["ai.generateFromImage"],
    async () => createNotImplementedError("ai.generateFromImage (Stage5)")
  );
}
let mainWindow = null;
function init() {
  const userData = app.getPath("userData");
  setUserDataPath(userData);
  getDb();
  registerSystemHandlers();
  registerPaperHandlers();
  registerAnnotationHandlers();
  registerNoteHandlers();
  registerAiHandlers();
}
app.whenReady().then(() => {
  init();
  mainWindow = createMainWindow();
});
app.on("window-all-closed", () => {
  closeDb();
  app.quit();
});
app.on("activate", () => {
  if (mainWindow === null) mainWindow = createMainWindow();
});
