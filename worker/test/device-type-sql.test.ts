import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

function readSql(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("the type migration keeps each device, and a second run keeps its type", () => {
  const db = new DatabaseSync(":memory:");
  const migration = readSql("../migrations/0002_device_type.sql");
  db.exec(readSql("../migrations/0001_devices.sql"));
  db.exec("INSERT INTO devices VALUES ('d1', 'hash-1', 'Kitchen tablet', 1, 2, NULL)");
  db.exec("INSERT INTO devices VALUES ('d2', 'hash-2', 'Old phone', 3, 4, 5)");

  db.exec(migration);
  db.exec("UPDATE devices SET type = 'tablet' WHERE id = 'd1'");
  db.exec(migration);

  const rows = db.prepare("SELECT * FROM devices ORDER BY id").all();
  assert.deepEqual(
    rows.map((row) => Object.values(row)),
    [
      ["d1", "hash-1", "Kitchen tablet", 1, 2, null, "tablet"],
      ["d2", "hash-2", "Old phone", 3, 4, 5, null],
    ],
  );
});
