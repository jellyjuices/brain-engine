import type { Group } from "./types.ts";

export function splitsByNote(groups: readonly Group[]): Map<string, Group> {
  const splits = groups.filter((g) => g.kind === "split").reverse();
  return new Map(splits.map((g) => [g.source.note, g]));
}
