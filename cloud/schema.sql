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
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS duel_profiles(account TEXT PRIMARY KEY, revision INTEGER, saved INTEGER, data TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS duel_invites(recipient TEXT, sender TEXT, room TEXT, name TEXT, sent INTEGER, PRIMARY KEY(recipient,sender));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS duel_cups(id TEXT PRIMARY KEY, version INTEGER, expires INTEGER, data TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS duel_rounds(id TEXT PRIMARY KEY, ended INTEGER, mode TEXT, duration INTEGER, moves INTEGER, forced INTEGER, skills TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS duel_rating(match TEXT, account TEXT, name TEXT, season TEXT, team INTEGER, ended INTEGER, change INTEGER, opponents TEXT, PRIMARY KEY(match,account));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS duel_season ON duel_rating(season,team,account,ended);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cup_scores(room TEXT PRIMARY KEY, winner INTEGER, ended INTEGER);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS finish15 AFTER UPDATE OF data ON rooms
WHEN json_extract(NEW.data,'$.g.done')=1 AND json_extract(OLD.data,'$.g.done')=0
BEGIN
 INSERT OR IGNORE INTO duel_rating
 SELECT json_extract(NEW.data,'$.g.matchId'),json_extract(value,'$.account'),json_extract(value,'$.name'),
 json_extract(value,'$.season'),json_extract(value,'$.team'),json_extract(value,'$.ended'),
 json_extract(value,'$.change'),json_extract(value,'$.opponents') FROM json_each(NEW.data,'$.rated');
 INSERT OR IGNORE INTO duel_rounds
 SELECT json_extract(NEW.data,'$.g.matchId'),json_extract(NEW.data,'$.stats.ended'),
 json_extract(NEW.data,'$.g.rules.mode'),json_extract(NEW.data,'$.stats.duration'),
 json_array_length(NEW.data,'$.g.journal'),json_extract(NEW.data,'$.stats.forced'),json_extract(NEW.data,'$.stats.skills')
 WHERE json_extract(NEW.data,'$.stats') IS NOT NULL;
 INSERT OR IGNORE INTO cup_scores SELECT json_extract(NEW.data,'$.cup')||':'||NEW.code,json_extract(NEW.data,'$.g.finish[0]')%2,json_extract(NEW.data,'$.stats.ended')
 WHERE json_extract(NEW.data,'$.cup') IS NOT NULL AND NOT coalesce(json_extract(NEW.data,'$.g.teamTie'),0);
END;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS duel_claims(account TEXT,season TEXT,PRIMARY KEY(account,season));
