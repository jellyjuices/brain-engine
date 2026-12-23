const KEEP = 20;

export interface MadeNote {
  path: string;
  created: boolean;
}

interface Landed {
  into?: string;
  made?: MadeNote;
}

const landed = new Map<string, Landed>();

function readAnswer(data: object): Landed {
  const { into, path, created } = data as Record<string, unknown>;
  return {
    ...(typeof into === "string" && { into }),
    ...(typeof path === "string" && typeof created === "boolean" && { made: { path, created } }),
  };
}

export function rememberLanded(itemId: string, data: unknown) {
  if (!data || typeof data !== "object") return;
  const answer = readAnswer(data);
  if (!answer.into && !answer.made) return;
  landed.set(itemId, answer);
  const oldest = landed.keys().next().value;
  if (landed.size > KEEP && oldest !== undefined) landed.delete(oldest);
}

export function landedPath(itemId: string): string | undefined {
  return landed.get(itemId)?.into;
}

export function madeNote(itemId: string): MadeNote | undefined {
  return landed.get(itemId)?.made;
}
