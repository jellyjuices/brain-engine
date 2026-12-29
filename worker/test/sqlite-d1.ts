import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

class SqliteStatement {
  db: DatabaseSync;
  sql: string;
  args: SQLInputValue[];

  constructor(db: DatabaseSync, sql: string, args: SQLInputValue[] = []) {
    this.db = db;
    this.sql = sql;
    this.args = args;
  }

  bind(...args: SQLInputValue[]) {
    return new SqliteStatement(this.db, this.sql, args);
  }

  rows() {
    return this.db
      .prepare(this.sql)
      .all(...this.args)
      .map((row) => ({ ...row }));
  }

  async first() {
    return this.rows()[0] ?? null;
  }

  async all() {
    return { success: true, results: this.rows() };
  }

  async run() {
    return this.all();
  }
}

export function sqliteD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const binding = {
    prepare: (sql: string) => new SqliteStatement(db, sql),
    async batch(statements: SqliteStatement[]) {
      db.exec("BEGIN");
      try {
        const answers = statements.map((one) => ({ success: true, results: one.rows() }));
        db.exec("COMMIT");
        return answers;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return { db, binding: binding as unknown as D1Database };
}
