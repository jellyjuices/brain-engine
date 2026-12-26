DROP TABLE IF EXISTS devices_next;

CREATE TABLE devices_next (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  revoked_at INTEGER,
  type TEXT
);

INSERT INTO devices_next (id, key_hash, name, created_at, last_seen, revoked_at, type)
SELECT
  old.id,
  old.key_hash,
  old.name,
  old.created_at,
  old.last_seen,
  old.revoked_at,
  (SELECT type FROM devices AS same WHERE same.id = old.id)
FROM (SELECT NULL AS type) AS no_type
CROSS JOIN devices AS old;

DROP TABLE devices;

ALTER TABLE devices_next RENAME TO devices;
