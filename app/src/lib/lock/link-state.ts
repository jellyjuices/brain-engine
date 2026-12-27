export type LinkStep =
  | { at: "asking" }
  | { at: "code"; code?: string }
  | { at: "name"; id: string; sent?: string }
  | { at: "done"; name: string };

const listeners = new Set<() => void>();
let step: LinkStep | null = null;

export function linkStep(): LinkStep | null {
  return step;
}

export function setLinkStep(next: LinkStep | null) {
  step = next;
  listeners.forEach((fn) => fn());
}

export function subscribeLink(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
