CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, version INTEGER NOT NULL, expires INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS rooms_expiry ON rooms(expires);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS portal_launches (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS portal_launch_expiry ON portal_launches(expires);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS lantern_results (
 match TEXT NOT NULL, account TEXT NOT NULL, nickname TEXT NOT NULL,
 ended INTEGER NOT NULL, points INTEGER NOT NULL, won INTEGER NOT NULL,
 PRIMARY KEY(match,account)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS lantern_time ON lantern_results(ended,account);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS lantern_finish AFTER UPDATE OF data ON rooms
WHEN json_extract(NEW.data,'$.g.done')=1 AND json_extract(OLD.data,'$.g.done')=0
BEGIN
 INSERT OR IGNORE INTO lantern_results
 SELECT json_extract(NEW.data,'$.g.matchId'),json_extract(value,'$.account'),
 json_extract(value,'$.name'),json_extract(value,'$.ended'),json_extract(value,'$.points'),json_extract(value,'$.won')
 FROM json_each(NEW.data,'$.awards');
END;
