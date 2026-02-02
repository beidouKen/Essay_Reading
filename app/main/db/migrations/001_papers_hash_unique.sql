-- Stage1: papers.hash 唯一约束，用于去重

CREATE UNIQUE INDEX IF NOT EXISTS idx_papers_hash ON papers(hash);
