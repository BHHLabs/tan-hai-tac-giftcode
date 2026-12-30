CREATE TABLE IF NOT EXISTS mam_ai_settings(id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)));
INSERT OR IGNORE INTO mam_ai_settings(id,enabled) VALUES(1,0);
CREATE TABLE IF NOT EXISTS mam_ai_usage(id INTEGER PRIMARY KEY,day_utc TEXT NOT NULL,session_key TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS mam_ai_day_session ON mam_ai_usage(day_utc,session_key);
