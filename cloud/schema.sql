CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, version INTEGER NOT NULL, expires INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS rooms_expiry ON rooms(expires);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS portal_launches (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS portal_launch_expiry ON portal_launches(expires);
