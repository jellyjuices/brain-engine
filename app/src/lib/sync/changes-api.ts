import type { Origin } from "@shared/ask/changes.ts";
import { api } from "./api.ts";

export interface ChangeLine {
  date: string;
  text: string;
  path: string;
  origin: Origin;
}

export interface Changes {
  lines: ChangeLine[];
  since: string;
  after: number;
}

function isChanges(data: unknown): data is Changes {
  return (
    typeof data === "object" &&
    data !== null &&
    "lines" in data &&
    Array.isArray((data as Changes).lines) &&
    "since" in data &&
    typeof (data as Changes).since === "string" &&
    "after" in data &&
    typeof (data as Changes).after === "number"
  );
}

export async function loadChanges(path: string): Promise<Changes | null> {
  const res = await api<Changes>(`/api/changes?path=${encodeURIComponent(path)}`);
  if (!res.ok) return null;
  return isChanges(res.data) ? res.data : null;
}
