import type { DatabaseSync } from "node:sqlite";
import { aiView, hiddenJson } from "../ai-view.ts";

export interface Filters {
  type?: string;
  tag?: string;
  area?: string;
  status?: string;
  folder?: string;
  limit?: number;
  all?: boolean;
}

export interface StatusFilters extends Filters {
  goalsWithStatus: string[];
}

export interface NoteRow {
  path: string;
  summary: string;
  folder: string;
}

const statusIn = (alias: string, goals: string[]) =>
  `((${alias}.type IS NOT 'Goal' AND ${alias}.status = ?) OR ${alias}.path IN (${goals.map(() => "?").join(",")}))`;

function where(f: StatusFilters, alias = "n"): { sql: string; args: (string | number)[] } {
  const parts: string[] = [];
  const args: (string | number)[] = [];
  if (f.type) { parts.push(`lower(${alias}.type) = lower(?)`); args.push(f.type); }
  if (f.tag) { parts.push(`${alias}.tags LIKE ?`); args.push(`% ${f.tag} %`); }
  if (f.area) { parts.push(`(${alias}.area = ? OR ${alias}.area LIKE ? OR ${alias}.tags LIKE ? OR ${alias}.path = ?)`); args.push(f.area, `% ${f.area} %`, `% ${f.area} %`, `areas/${f.area}.md`); }
  if (f.status) { parts.push(statusIn(alias, f.goalsWithStatus)); args.push(f.status, ...f.goalsWithStatus); }
  if (f.folder) { parts.push(`${alias}.folder = ?`); args.push(f.folder); }
  if (!f.all && f.folder !== ".archive") parts.push(`NOT (${alias}.folder = '.archive' AND ${alias}.type = 'Capture')`);
  parts.push(`${alias}.path NOT IN (SELECT value FROM json_each(?))`);
  args.push(hiddenJson());
  return { sql: ` AND ${parts.join(" AND ")}`, args };
}

const shownRow = (row: NoteRow): NoteRow => ({ ...row, summary: aiView()?.hide(row.path, row.summary) ?? row.summary });

export function allowedNotes(db: DatabaseSync, f: StatusFilters): Map<string, NoteRow> {
  const clause = where(f);
  const rows = db.prepare(`SELECT path, summary, folder FROM notes n WHERE 1=1${clause.sql}`).all(...clause.args) as unknown as NoteRow[];
  return new Map(rows.map((row) => [row.path, shownRow(row)]));
}

export function recentNotes(db: DatabaseSync, f: StatusFilters, limit: number): NoteRow[] {
  const clause = where(f);
  return db.prepare(`SELECT path, summary, folder FROM notes n WHERE 1=1${clause.sql} ORDER BY (n.folder = '.archive'), mtime DESC LIMIT ?`).all(...clause.args, limit) as unknown as NoteRow[];
}
