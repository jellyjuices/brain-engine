import { useEffect, useState } from "react";
import type { SourceState, UnsortedRow } from "./found-check-data.ts";

const READ_MS = 4000;

function withState(rows: UnsortedRow[], pick: (state: SourceState) => boolean, to: SourceState) {
  return rows.map((r) => (r.kind !== "capture" && pick(r.state) ? { ...r, state: to } : r));
}

export function useFakeReader(start: UnsortedRow[]) {
  const [rows, setRows] = useState(start);
  const [gone, setGone] = useState<string[]>([]);
  const reading = rows.some((r) => r.kind !== "capture" && r.state === "reading");

  useEffect(() => {
    if (!reading) return;
    const timer = setTimeout(
      () => setRows((rs) => withState(rs, (s) => s === "reading", "ready")),
      READ_MS,
    );
    return () => clearTimeout(timer);
  }, [reading]);

  return {
    rows: rows.filter((r) => !gone.includes(r.id)),
    retry(id: string) {
      setRows((rs) =>
        rs.map((r) => (r.id === id && r.kind !== "capture" ? { ...r, state: "reading" } : r)),
      );
    },
    remove(id: string) {
      setGone((g) => [...g, id]);
    },
    restore(id: string) {
      setGone((g) => g.filter((x) => x !== id));
    },
  };
}
