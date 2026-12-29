const KEEP = 20;

export interface MadeNote {
  path: string;
  created: boolean;
}

interface Landed {
  into?: string;
  made?: MadeNote;
  hash?: string;
}

const landed = new Map<string, Landed>();

function readAnswer(data: object): Landed {
  const { into, path, created, hash } = data as Record<string, unknown>;
  return {
    ...(typeof into === "string" && { into }),
    ...(typeof hash === "string" && { hash }),
    ...(typeof path === "string" && typeof created === "boolean" && { made: { path, created } }),
  };
}

export function rememberLanded(itemId: string, data: unknown) {
  if (!data || typeof data !== "object") return;
  const answer = readAnswer(data);
  if (Object.keys(answer).length === 0) return;
  landed.set(itemId, answer);
  const oldest = landed.keys().next().value;
  if (landed.size > KEEP && oldest !== undefined) landed.delete(oldest);
}

export function landedPath(itemId: string): string | undefined {
  return landed.get(itemId)?.into;
}

export function landedHash(itemId: string): string | undefined {
  return landed.get(itemId)?.hash;
}

export function madeNote(itemId: string): MadeNote | undefined {
  return landed.get(itemId)?.made;
}
