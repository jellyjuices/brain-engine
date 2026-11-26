const KEEP = 20;
const held = new Set<string>();
const words = new Map<string, string>();
const told = new Set<string>();
let tell: ((text: string) => void) | null = null;

export function onRefusal(fn: (text: string) => void): () => void {
  tell = fn;
  return () => {
    tell = null;
  };
}

export function holdRefusal(itemId: string) {
  held.add(itemId);
}

export function rememberRefusal(itemId: string, text: string) {
  if (held.has(itemId)) {
    words.set(itemId, text);
    return;
  }
  tell?.(text);
  told.add(itemId);
  const oldest = told.values().next().value;
  if (told.size > KEEP && oldest !== undefined) told.delete(oldest);
}

export function takeRefusal(itemId: string): string | undefined {
  held.delete(itemId);
  const text = words.get(itemId);
  words.delete(itemId);
  return text;
}

export function wasTold(itemId: string): boolean {
  return held.has(itemId) || told.delete(itemId);
}
