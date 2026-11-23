import { changed, run, type Row } from "./outbox-db.ts";

async function update(id: string, refused: number | undefined) {
  const row = await run("readonly", (s) => s.get(id) as IDBRequest<Row | undefined>);
  if (!row) return;
  const next: Row = { ...row, refused };
  if (refused === undefined) delete next.refused;
  await run("readwrite", (s) => s.put(next));
  changed();
}

export function markRefused(id: string, status: number) {
  return update(id, status);
}

export function retryRefused(id: string) {
  return update(id, undefined);
}
