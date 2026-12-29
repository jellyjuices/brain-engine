import { homedir } from "node:os";
import { join } from "node:path";
import { lockedNotes } from "./locked.ts";
import { aiOn } from "./privacy.ts";
import { openIndex } from "./search/schema.ts";
import { hasVectors, type Pending, pendingEntries, storeVectors } from "./search/vectors.ts";
import { MODEL, QUERY_PREFIX } from "../../shared/search/embed-prefix.ts";

export { MODEL };

const BATCH = 32;

export type EmbedKind = "query" | "document";

export interface Embedder {
  readonly model: string;
  embed(texts: string[], kind: EmbedKind): Promise<ArrayLike<number>[]>;
}

interface Extractor {
  (
    texts: string[],
    options: { pooling: "cls"; normalize: boolean },
  ): Promise<{ tolist(): number[][] }>;
}

export interface Transformers {
  env: { cacheDir: string | null; allowRemoteModels: boolean };
  pipeline(task: "feature-extraction", model: string, options: { dtype: "q8" }): Promise<unknown>;
}

const TRANSFORMERS = "@huggingface/transformers";

export type LoadTransformers = () => Promise<Transformers>;

const importTransformers: LoadTransformers = async () =>
  (await import(TRANSFORMERS)) as Transformers;

function modelDir(): string {
  const base = process.env.XDG_CACHE_HOME || join(homedir(), ".cache");
  return join(base, "brain", "models");
}

export async function loadEmbedder(
  load: LoadTransformers = importTransformers,
): Promise<Embedder | null> {
  if (process.env.BRAIN_EMBED === "off") return null;
  try {
    const lib = await load();
    lib.env.cacheDir = modelDir();
    lib.env.allowRemoteModels = process.env.BRAIN_MODEL_FETCH === "1";
    const extractor = (await lib.pipeline("feature-extraction", MODEL, {
      dtype: "q8",
    })) as Extractor;
    return {
      model: MODEL,
      async embed(texts, kind) {
        const input = kind === "query" ? texts.map((text) => QUERY_PREFIX + text) : texts;
        const output = await extractor(input, { pooling: "cls", normalize: true });
        return output.tolist();
      },
    };
  } catch {
    return null;
  }
}

function openEntries(root: string, entries: Pending[]): Pending[] {
  const locked = lockedNotes(root);
  return entries.filter((entry) => !locked.has(entry.path));
}

export function pendingCount(root: string, model = MODEL): number {
  const db = openIndex(root);
  try {
    return openEntries(root, pendingEntries(db, model)).length;
  } finally {
    db.close();
  }
}

export function meaningReady(root: string, model = MODEL): boolean {
  const db = openIndex(root);
  try {
    return hasVectors(db, model);
  } finally {
    db.close();
  }
}

export async function embedPending(
  root: string,
  embedder: Embedder,
  batch = BATCH,
): Promise<number> {
  const db = openIndex(root);
  try {
    const pending = openEntries(root, pendingEntries(db, embedder.model));
    for (let start = 0; start < pending.length; start += batch) {
      if (!aiOn()) return start;
      const items = openEntries(root, pending.slice(start, start + batch));
      if (!items.length) continue;
      const vectors = await embedder.embed(
        items.map((item) => item.embed),
        "document",
      );
      const stillOpen = new Set(openEntries(root, items));
      db.exec("BEGIN");
      storeVectors(db, embedder.model, items, vectors.map((vector, i) => (stillOpen.has(items[i]!) ? vector : undefined)));
      db.exec("COMMIT");
    }
    return pending.length;
  } finally {
    db.close();
  }
}

export async function queryVector(
  embedder: Embedder | null,
  q: string,
): Promise<ArrayLike<number> | null> {
  if (!embedder || !q.trim()) return null;
  try {
    return (await embedder.embed([q], "query"))[0] ?? null;
  } catch {
    return null;
  }
}
