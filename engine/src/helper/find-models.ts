import { type HelperConfig, isModelName, savedHelperConfig } from "./config.ts";

export interface ModelServer {
  from: string;
  url: string;
}

export interface FoundModel extends ModelServer {
  name: string;
}

const FIND_MS = 1_000;
const OTHER_SERVER = "Model server";
const USUAL_SERVERS: ModelServer[] = [
  { from: "Ollama", url: "http://127.0.0.1:11434" },
  { from: "LM Studio", url: "http://127.0.0.1:1234" },
  { from: "llama.cpp", url: "http://127.0.0.1:8080" },
];

type Asked = ModelServer & Pick<HelperConfig, "token">;

const portOf = (url: string) => new URL(url).port;

function serversToAsk(usual: ModelServer[]): Asked[] {
  const set = savedHelperConfig();
  if (!set) return usual;
  const { url, token } = set;
  const known = usual.find((server) => portOf(server.url) === portOf(url));
  if (!known) return [...usual, { from: OTHER_SERVER, url, token }];
  return usual.map((server) => (server === known ? { from: known.from, url, token } : server));
}

function namesIn(reply: unknown): string[] {
  const data = (reply as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  const names = data.map((entry: { id?: unknown } | null) => entry?.id);
  return [...new Set(names.filter((name) => typeof name === "string" && isModelName(name)))] as string[];
}

async function modelsAt({ from, url, token }: Asked): Promise<FoundModel[]> {
  try {
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(`${url}/v1/models`, { headers, redirect: "error", signal: AbortSignal.timeout(FIND_MS) });
    return res.ok ? namesIn(await res.json()).map((name) => ({ name, from, url })) : [];
  } catch {
    return [];
  }
}

export async function findModels(usual = USUAL_SERVERS): Promise<FoundModel[]> {
  return (await Promise.all(serversToAsk(usual).map(modelsAt))).flat();
}
