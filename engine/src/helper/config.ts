import { configValue } from "../core/home.ts";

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

const jobModel = (kind: string) => configValue(`BRAIN_HELPER_MODEL_${kind.toUpperCase()}`)?.trim();

export function helperConfig(kind?: string): HelperConfig | null {
  const rawUrl = configValue("BRAIN_HELPER_URL")?.trim();
  const mainModel = configValue("BRAIN_HELPER_MODEL")?.trim();
  if (!rawUrl || !mainModel) return null;
  const url = loopbackUrl(rawUrl);
  if (!url) return null;
  const model = (kind && jobModel(kind)) || mainModel;
  const token = configValue("BRAIN_HELPER_TOKEN")?.trim();
  return token ? { url, model, token } : { url, model };
}
