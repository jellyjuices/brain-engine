import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

const PLUGINS = "/api/plugins";
const FAULT_STATES = new Set(["broken", "not set up"]);

export interface PluginField {
  key: string;
  label: string;
  kind: "text" | "secret" | "copy" | "choice" | "oauth";
  help: string;
  to?: string;
  caution?: string;
  value?: string;
  unavailable?: boolean;
  saved?: boolean;
}

export interface Plugin {
  name: string;
  title: string;
  does: string;
  icon?: string;
  reads?: string;
  changes?: string;
  needs?: string;
  connect?: string;
  now?: string;
  stops?: string;
  safe?: string;
  state: "on" | "off" | "not set up" | "broken" | "planned";
  fix?: string;
  on: boolean;
  setup: PluginField[];
}

export interface PluginChange {
  on?: boolean;
  setup?: Record<string, string>;
  copied?: string;
}

interface PluginsRead {
  plugins?: Plugin[];
}

export async function fetchPlugins(): Promise<Loaded<Plugin[]>> {
  const res = await api<PluginsRead>(PLUGINS);
  if (!res.ok) return failed(res);
  return res.data.plugins ? { kind: "ready", data: res.data.plugins } : { kind: "error" };
}

export function savePlugin(name: string, change: PluginChange): Promise<ApiResult<PluginsRead>> {
  return api(PLUGINS, { method: "PUT", body: { name, ...change } });
}

export function startSignIn(name: string): Promise<ApiResult<{ url?: string }>> {
  return api(`${PLUGINS}/connect/${encodeURIComponent(name)}`, { method: "POST" });
}

export function faultsOf(plugins: Plugin[]): Plugin[] {
  return plugins.filter(({ state }) => FAULT_STATES.has(state));
}
