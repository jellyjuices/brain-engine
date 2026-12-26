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
  toward_path: string | null;
}

interface DeviceRecord {
  id: string;
  key_hash: string;
  name: string;
  created_at: number;
  last_seen: number;
  revoked_at: number | null;
  type: string | null;
}

export class FakeD1 {
  devices = new Map<string, DeviceRecord>();
  codes = new Map<string, { created_at: number; expires_at: number }>();
  attempts = new Map<string, Attempt>();
  inbox = new Map<string, InboxRow>();
  hasFromPath = true;
  hasTowardPath = true;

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
    if (this.sql.startsWith("ALTER")) return;
    if (this.sql.includes("from_path") && !this.db.hasFromPath) throw this.noColumn("from_path");
    if (this.sql.includes("toward_path") && !this.db.hasTowardPath)
      throw this.noColumn("toward_path");
  }

  noColumn(name: string): Error {
    const said = this.sql.startsWith("INSERT")
      ? `table inbox has no column named ${name}`
      : `no such column: ${name}`;
    return new Error(`D1_ERROR: ${said}: SQLITE_ERROR`);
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

  firstDevice<T>(): T | null | undefined {
    const [a, b] = this.args as [string, string];
    if (this.sql.startsWith("SELECT id, last_seen FROM devices")) {
      const row = [...this.db.devices.values()].find((d) => d.key_hash === a && !d.revoked_at);
      return (row ? { id: row.id, last_seen: row.last_seen } : null) as T | null;
    }
    if (this.sql.startsWith("UPDATE devices SET revoked_at")) {
      const row = this.db.devices.get(b);
      if (!row || row.revoked_at) return null;
      row.revoked_at = a as unknown as number;
      return { id: row.id } as T;
    }
    if (this.sql.startsWith("UPDATE devices SET name")) return this.renameDevice() as T | null;
    return undefined;
  }

  firstCode(): { code_hash: string } | null | undefined {
    const [hash, now] = this.args as [string, number];
    const row = this.db.codes.get(hash);
    if (this.sql.startsWith("SELECT code_hash FROM pair_codes"))
      return row ? { code_hash: hash } : null;
    if (!this.sql.startsWith("DELETE FROM pair_codes WHERE code_hash")) return undefined;
    if (!row || row.expires_at <= now) return null;
    this.db.codes.delete(hash);
    return { code_hash: hash };
  }

  renameDevice(): { id: string } | null {
    const [name, id, unlocked] = this.args as [string, string, number];
    const row = this.db.devices.get(id);
    if (!row || row.revoked_at || (unlocked !== 1 && row.name !== "")) return null;
    row.name = name;
    return { id };
  }

  runDevice(): boolean {
    const [a, b, c, d, e] = this.args as [string, string, number, number, string | null];
    if (this.sql.startsWith("INSERT INTO devices"))
      this.db.devices.set(a, {
        id: a,
        key_hash: b,
        name: "",
        created_at: c,
        last_seen: d,
        revoked_at: null,
        type: e,
      });
    else if (this.sql.startsWith("INSERT INTO pair_codes"))
      this.db.codes.set(a, { created_at: b as unknown as number, expires_at: c });
    else if (this.sql.startsWith("DELETE FROM pair_codes WHERE expires_at")) {
      for (const [hash, row] of this.db.codes)
        if (row.expires_at <= (a as unknown as number)) this.db.codes.delete(hash);
    } else if (this.sql.startsWith("UPDATE devices SET last_seen")) {
      const row = this.db.devices.get(b);
      if (row) row.last_seen = a as unknown as number;
    } else return false;
    return true;
  }

  async first<T>(): Promise<T | null> {
    const device = this.firstDevice<T>();
    if (device !== undefined) return device;
    const code = this.firstCode();
    if (code !== undefined) return code as T | null;
    const [a] = this.args as [string];
    if (this.sql.startsWith("INSERT INTO login_attempts")) return this.takeTry() as T;
    if (this.sql.startsWith("SELECT client_id, received_at FROM inbox"))
      return (this.db.inbox.get(a) as T) ?? null;
    throw new Error(`FakeD1 first: unknown SQL ${this.sql}`);
  }

  async all<T>(): Promise<{ results: T[] }> {
    if (this.sql.startsWith("SELECT id, name, type, created_at, last_seen FROM devices")) {
      const rows = [...this.db.devices.values()]
        .filter((d) => !d.revoked_at)
        .map(({ id, name, type, created_at, last_seen }) => ({
          id,
          name,
          type,
          created_at,
          last_seen,
        }));
      return { results: rows as T[] };
    }
    this.needColumns();
    if (
      this.sql.startsWith(
        "SELECT client_id, created_at, text, tags, received_at, into_path, from_path, toward_path FROM inbox ORDER BY received_at ASC",
      )
    ) {
      const rows = [...this.db.inbox.values()].sort((x, y) => x.received_at - y.received_at);
      return { results: rows as T[] };
    }
    throw new Error(`FakeD1 all: unknown SQL ${this.sql}`);
  }

  private addFromPath(): void {
    if (this.db.hasFromPath)
      throw new Error("D1_ERROR: duplicate column name: from_path: SQLITE_ERROR");
    this.db.hasFromPath = true;
  }

  private addTowardPath(): void {
    if (this.db.hasTowardPath)
      throw new Error("D1_ERROR: duplicate column name: toward_path: SQLITE_ERROR");
    this.db.hasTowardPath = true;
  }

  private insertInbox(): void {
    const [a, b, c, d, e, f, g, h] = this.args as [
      string,
      string,
      string,
      string,
      number,
      string | null,
      string | null,
      string | null,
    ];
    if (this.db.inbox.has(a)) return;
    this.db.inbox.set(a, {
      client_id: a,
      created_at: b,
      text: c,
      tags: d,
      received_at: e,
      into_path: f ?? null,
      from_path: g ?? null,
      toward_path: h ?? null,
    });
  }

  async run(): Promise<{ success: true }> {
    if (this.runDevice()) return { success: true };
    const [a, b] = this.args as [string, string];
    this.needColumns();
    if (this.sql === "ALTER TABLE inbox ADD COLUMN from_path TEXT") {
      this.addFromPath();
    } else if (this.sql === "ALTER TABLE inbox ADD COLUMN toward_path TEXT") {
      this.addTowardPath();
    } else if (this.sql.startsWith("DELETE FROM login_attempts")) {
      this.db.attempts.delete(a);
      this.db.attempts.delete(b);
    } else if (this.sql.startsWith("INSERT OR IGNORE INTO inbox")) {
      this.insertInbox();
    } else if (this.sql.startsWith("DELETE FROM inbox")) {
      this.db.inbox.delete(a);
    } else {
      throw new Error(`FakeD1 run: unknown SQL ${this.sql}`);
    }
    return { success: true };
  }
}
