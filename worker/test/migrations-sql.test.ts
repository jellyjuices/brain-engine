import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const MIGRATIONS = new URL("../migrations/", import.meta.url);
const TABLES = ["devices", "pair_claims", "pair_codes"];

function columnsAfter(files: URL[]) {
  const db = new DatabaseSync(":memory:");
  files.forEach((file) => db.exec(readFileSync(file, "utf8")));
  return TABLES.map((table) =>
    db
      .prepare(`SELECT name, type, "notnull", pk FROM pragma_table_info('${table}')`)
      .all()
      .map((column) => Object.values(column)),
  );
}

test("the migrations and schema.sql make the same pairing tables", () => {
  const migrations = readdirSync(MIGRATIONS)
    .sort()
    .map((name) => new URL(name, MIGRATIONS));
  const schema = new URL("../schema.sql", import.meta.url);
  assert.deepEqual(columnsAfter(migrations), columnsAfter([schema]));
});
