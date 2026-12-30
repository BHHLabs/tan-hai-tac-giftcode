CREATE TABLE IF NOT EXISTS stats_totals(id INTEGER PRIMARY KEY CHECK(id=1),visits INTEGER NOT NULL DEFAULT 0,rating_count INTEGER NOT NULL DEFAULT 0,rating_sum INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO stats_totals(id) VALUES(1);
CREATE TABLE IF NOT EXISTS stats_daily(day TEXT PRIMARY KEY,visits INTEGER NOT NULL DEFAULT 0,rating_events INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS visit_sessions(id TEXT PRIMARY KEY,day TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS site_ratings(id TEXT PRIMARY KEY,stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),day TEXT NOT NULL,updated_ms INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS visit_added AFTER INSERT ON visit_sessions BEGIN UPDATE stats_totals SET visits=visits+1 WHERE id=1; INSERT INTO stats_daily(day,visits) VALUES(NEW.day,1) ON CONFLICT(day) DO UPDATE SET visits=visits+1; END;
CREATE TRIGGER IF NOT EXISTS rating_added AFTER INSERT ON site_ratings BEGIN UPDATE stats_totals SET rating_count=rating_count+1,rating_sum=rating_sum+NEW.stars WHERE id=1; INSERT INTO stats_daily(day,rating_events) VALUES(NEW.day,1) ON CONFLICT(day) DO UPDATE SET rating_events=rating_events+1; END;
CREATE TRIGGER IF NOT EXISTS rating_changed AFTER UPDATE OF stars ON site_ratings WHEN NEW.stars<>OLD.stars BEGIN UPDATE stats_totals SET rating_sum=rating_sum+NEW.stars-OLD.stars WHERE id=1; INSERT INTO stats_daily(day,rating_events) VALUES(NEW.day,1) ON CONFLICT(day) DO UPDATE SET rating_events=rating_events+1; END;
