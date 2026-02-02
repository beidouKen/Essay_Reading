-- Stage3: annotations 表（归一化坐标 rects_json，按 paper_id + page 查询）

DROP TABLE IF EXISTS annotations;

CREATE TABLE annotations (
  id TEXT PRIMARY KEY,
  paper_id TEXT NOT NULL,
  page INTEGER NOT NULL,
  type TEXT NOT NULL,
  rects_json TEXT NOT NULL,
  color TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (paper_id) REFERENCES papers(id)
);

CREATE INDEX IF NOT EXISTS idx_annotations_paper_page ON annotations(paper_id, page);
