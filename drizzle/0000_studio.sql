CREATE TABLE IF NOT EXISTS brands (name TEXT PRIMARY KEY, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS briefs (id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, created INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS brief_fingerprint ON briefs(fingerprint,created);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, brief TEXT NOT NULL, platform TEXT NOT NULL, day INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'queued', lease INTEGER DEFAULT 0, attempts INTEGER DEFAULT 0, error TEXT, lease_token TEXT);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS job_state ON jobs(state,lease);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, job TEXT NOT NULL, brief TEXT NOT NULL, platform TEXT NOT NULL, day INTEGER NOT NULL, created INTEGER NOT NULL, due INTEGER NOT NULL, state TEXT NOT NULL, score INTEGER NOT NULL, content TEXT NOT NULL, publish INTEGER DEFAULT 0, url TEXT, error TEXT, delivered_at INTEGER);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS post_due ON posts(state,publish,due);
