import { configValue } from "../core/home.ts";
import { aiOn } from "../core/privacy.ts";

export interface HelperConfig {
  url: string;
  model: string;
  token?: string;
}

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

function loopbackUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!LOOPBACK.has(url.hostname)) return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

const BREAKS = /[\p{Cc}\u2028\u2029]/u;

export function pickedUrl(raw: string): string | null {
  if (BREAKS.test(raw) || !URL.canParse(raw)) return null;
  const { protocol, username, password, search, hash } = new URL(raw);
  return protocol === "http:" && !(username || password || search || hash) ? loopbackUrl(raw) : null;
}

export const isModelName = (name: string) => name.trim() !== "" && !BREAKS.test(name);

const jobModel = (kind: string) => configValue(`BRAIN_HELPER_MODEL_${kind.toUpperCase()}`)?.trim();

export const helperConfig = (kind?: string): HelperConfig | null => (aiOn() ? savedHelperConfig(kind) : null);

export function savedHelperConfig(kind?: string): HelperConfig | null {
  const rawUrl = configValue("BRAIN_HELPER_URL")?.trim();
  const mainModel = configValue("BRAIN_HELPER_MODEL")?.trim();
  if (!rawUrl || !mainModel) return null;
  const url = loopbackUrl(rawUrl);
  if (!url) return null;
  const model = (kind && jobModel(kind)) || mainModel;
  const token = configValue("BRAIN_HELPER_TOKEN")?.trim();
  return token ? { url, model, token } : { url, model };
}
