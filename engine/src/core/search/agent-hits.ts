import { NO_NAME } from "../../../shared/search/index.ts";
import type { FindResult } from "./fused.ts";
import { findHits, type FindHit } from "./hits.ts";

type MatchedBy = "name" | "words" | "meaning";

export interface AgentHit extends FindHit {
  by: MatchedBy;
}

export function agentHits(result: FindResult): AgentHit[] {
  const named = new Set(result.hits.filter((hit) => hit.tier < NO_NAME).map((hit) => hit.entry.subject));
  const worded = new Set(result.hits.filter((hit) => result.byWords?.has(hit.entry.id)).map((hit) => hit.entry.subject));
  const by = (path: string): MatchedBy => (named.has(path) ? "name" : worded.has(path) ? "words" : "meaning");
  return findHits(result).map((hit) => ({ ...hit, by: by(hit.path) }));
}
