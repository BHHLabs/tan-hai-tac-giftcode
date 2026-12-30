-- Additive migration on existing chat D1; Worker applies idempotently when first used.
CREATE TABLE IF NOT EXISTS mini_names(actor TEXT PRIMARY KEY,nickname TEXT NOT NULL,last_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS mini_names_seen ON mini_names(last_at);
CREATE TRIGGER IF NOT EXISTS mini_name_lock AFTER INSERT ON mini_messages WHEN NEW.role='guest' BEGIN
 INSERT INTO mini_names(actor,nickname,last_at) VALUES(NEW.actor,NEW.nickname,NEW.created)
 ON CONFLICT(actor) DO UPDATE SET nickname=CASE WHEN mini_names.last_at<NEW.created-2592000000 THEN excluded.nickname ELSE mini_names.nickname END,last_at=excluded.last_at;
END;
