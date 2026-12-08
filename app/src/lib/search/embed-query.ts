import { MODEL, QUERY_PREFIX } from "@shared/search/embed-prefix.ts";

let pipeline: unknown | null = null;

export async function embedQuery(text: string): Promise<Int8Array | null> {
  try {
    if (pipeline === null) {
      const lib = await import("@huggingface/transformers");
      pipeline = await (
        lib as {
          pipeline: (task: string, model: string, options: { dtype: string }) => Promise<unknown>;
        }
      ).pipeline("feature-extraction", MODEL, { dtype: "q8" });
    }
    const extractor = pipeline as {
      (
        texts: string[],
        options: { pooling: string; normalize: boolean },
      ): Promise<{ tolist(): number[][] }>;
    };
    const result = await extractor([QUERY_PREFIX + text], {
      pooling: "cls",
      normalize: true,
    });
    const raw = result.tolist()[0] ?? [];
    let peak = 0;
    for (let i = 0; i < raw.length; i += 1) {
      peak = Math.max(peak, Math.abs(raw[i] ?? 0));
    }
    const scale = peak > 0 ? 127 / peak : 0;
    return Int8Array.from({ length: raw.length }, (_, i) => Math.round((raw[i] ?? 0) * scale));
  } catch {
    return null;
  }
}
