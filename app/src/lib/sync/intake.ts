import { api } from "./api.ts";

export type IntakeTrack = "self" | "work";

export interface IntakeQuestion {
  question: string;
  lens?: string;
  privacy?: "full" | "headline";
  stage?: string;
}

export interface IntakePhase {
  key: string;
  name: string;
  questions: IntakeQuestion[];
}

export interface IntakeNext {
  threads: IntakeQuestion[];
  track?: IntakeTrack;
  tracks?: Record<IntakeTrack, IntakePhase[]>;
}

export type IntakeResult =
  { kind: "ready"; next: IntakeNext } | { kind: "offline" } | { kind: "error" };

export async function fetchIntakeNext(): Promise<IntakeResult> {
  const res = await api<Partial<IntakeNext>>("/api/intake/next");
  if (!res.ok) return res.offline ? { kind: "offline" } : { kind: "error" };
  return { kind: "ready", next: { ...res.data, threads: res.data.threads ?? [] } };
}
