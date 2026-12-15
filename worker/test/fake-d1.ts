interface Attempt {
  count: number;
  first_at: number;
}
interface InboxRow {
  client_id: string;
  created_at: string;
  text: string;
  tags: string;
  received_at: number;
  into_path: string | null;
  from_path: string | null;
}

export class FakeD1 {
  attempts = new Map<string, Attempt>();
  inbox = new Map<string, InboxRow>();
  hasFromPath = true;

  prepare(sql: string) {
    return new FakeStatement(this, sql.replace(/\s+/g, " ").trim(), []);
  }
}

class FakeStatement {
  db: FakeD1;
  sql: string;
  args: unknown[];

  constructor(db: FakeD1, sql: string, args: unknown[]) {
    this.db = db;
    this.sql = sql;
    this.args = args;
  }

  bind(...args: unknown[]) {
    return new FakeStatement(this.db, this.sql, args);
  }

  needColumns() {
    if (this.sql.includes("from_path") && !this.sql.startsWith("ALTER") && !this.db.hasFromPath)
      throw new Error("D1_ERROR: no such column: from_path: SQLITE_ERROR");
  }

  takeTry(): Attempt {
    const [ip, now, window] = this.args as [string, number, number];
    const row = this.db.attempts.get(ip);
    const next =
      row && now - row.first_at < window
        ? { count: row.count + 1, first_at: row.first_at }
        : { count: 1, first_at: now };
    this.db.attempts.set(ip, next);
    return next;
  }

  async first<T>(): Promise<T | null> {
    const [a] = this.args as [string];
    if (this.sql.startsWith("INSERT INTO login_attempts")) return this.takeTry() as T;
    if (this.sql.startsWith("SELECT client_id, received_at FROM inbox"))
      return (this.db.inbox.get(a) as T) ?? null;
    throw new Error(`FakeD1 first: unknown SQL ${this.sql}`);
  }

  async all<T>(): Promise<{ results: T[] }> {
    this.needColumns();
    if (
      this.sql.startsWith(
        "SELECT client_id, created_at, text, tags, received_at, into_path, from_path FROM inbox ORDER BY received_at ASC",
      )
    ) {
      const rows = [...this.db.inbox.values()].sort((x, y) => x.received_at - y.received_at);
      return { results: rows as T[] };
    }
    throw new Error(`FakeD1 all: unknown SQL ${this.sql}`);
  }

  async run(): Promise<{ success: true }> {
    const [a, b, c, d, e, f, g] = this.args as [
      string,
      string,
      string,
      string,
      number,
      string | null,
      string | null,
    ];
    this.needColumns();
    if (this.sql === "ALTER TABLE inbox ADD COLUMN from_path TEXT") {
      if (this.db.hasFromPath)
        throw new Error("D1_ERROR: duplicate column name: from_path: SQLITE_ERROR");
      this.db.hasFromPath = true;
    } else if (this.sql.startsWith("DELETE FROM login_attempts")) {
      this.db.attempts.delete(a);
      this.db.attempts.delete(b);
    } else if (this.sql.startsWith("INSERT OR IGNORE INTO inbox")) {
      if (!this.db.inbox.has(a))
        this.db.inbox.set(a, {
          client_id: a,
          created_at: b,
          text: c,
          tags: d,
          received_at: e,
          into_path: f ?? null,
          from_path: g ?? null,
        });
    } else if (this.sql.startsWith("DELETE FROM inbox")) {
      this.db.inbox.delete(a);
    } else {
      throw new Error(`FakeD1 run: unknown SQL ${this.sql}`);
    }
    return { success: true };
  }
}
