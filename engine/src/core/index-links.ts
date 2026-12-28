import type { Relation } from "../../shared/relations/index.ts";
import { isHiddenPath } from "./ai-view.ts";
import { openIndex, updateIndex } from "./search.ts";

export function relationsOf(root: string, path: string): { out: Relation[]; in: Relation[] } {
  updateIndex(root);
  const db = openIndex(root);
  try {
    const rows = (sql: string) => (db.prepare(sql).all(path) as Record<string, string | null>[]).map((r) => {
      const rel: Relation = { from: r.from!, to: r.to!, heading: r.heading! };
      if (r.role) rel.role = r.role;
      if (r.time) rel.time = r.time;
      return rel;
    }).filter((rel) => !isHiddenPath(rel.from) && !isHiddenPath(rel.to));
    return {
      out: rows('SELECT * FROM relations WHERE "from" = ? ORDER BY rowid'),
      in: rows('SELECT * FROM relations WHERE "to" = ? ORDER BY "from", rowid'),
    };
  } finally {
    db.close();
  }
}

export function todosNaming(root: string, path: string, opts: { done?: boolean } = {}): { path: string; text: string; done: boolean }[] {
  updateIndex(root);
  const db = openIndex(root);
  try {
    const rows = db.prepare("SELECT path, text, done FROM todo_subjects WHERE subject = ? ORDER BY path, rowid").all(path) as { path: string; text: string; done: number }[];
    return rows.map((r) => ({ path: r.path, text: r.text, done: r.done === 1 })).filter((r) => opts.done === undefined || r.done === opts.done);
  } finally {
    db.close();
  }
}
