import type { NearSubject, SortHits } from "./types.ts";

const MIN_NEAR_HITS = 2;
const SURE_NEAR_HITS = 3;
const SURE_RATIO = 2;
const TOP_HITS = 3;

export function nearSubjects(hits: SortHits, homes: ReadonlySet<string>): NearSubject[] {
  const scoresBySubject = new Map<string, number[]>();
  for (const hit of hits) {
    const path = hit.entry.subject;
    if (!homes.has(path)) continue;
    const scores = scoresBySubject.get(path) ?? [];
    scores.push(hit.score);
    scoresBySubject.set(path, scores);
  }
  return [...scoresBySubject.entries()]
    .map(([path, scores]): NearSubject => ({ path, score: topSum(scores), count: scores.length }))
    .filter((near) => near.count >= MIN_NEAR_HITS)
    .sort((a, b) => b.score - a.score || (a.path < b.path ? -1 : 1));
}

function topSum(scores: number[]): number {
  return [...scores].sort((a, b) => b - a).slice(0, TOP_HITS).reduce((sum, score) => sum + score, 0);
}

export function sureOf(top: NearSubject, next: NearSubject | undefined): boolean {
  return top.count >= SURE_NEAR_HITS && (!next || top.score >= SURE_RATIO * next.score);
}
