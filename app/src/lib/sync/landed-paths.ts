const KEEP = 20;
const landed = new Map<string, string>();

export function rememberLanded(itemId: string, data: unknown) {
  if (!data || typeof data !== "object") return;
  const into = (data as { into?: unknown }).into;
  if (typeof into !== "string") return;
  landed.set(itemId, into);
  const oldest = landed.keys().next().value;
  if (landed.size > KEEP && oldest !== undefined) landed.delete(oldest);
}

export function landedPath(itemId: string): string | undefined {
  return landed.get(itemId);
}
