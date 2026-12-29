import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  savePlugin,
  startSignIn,
  type Plugin,
  type PluginChange,
  type PluginField,
} from "@/lib/sync/plugins-api.ts";

export type SendPlugin = (name: string, change: PluginChange) => Promise<Plugin | undefined>;

const words = copy.plugins;

export async function sendPlugin(name: string, change: PluginChange): Promise<Plugin | undefined> {
  const res = await savePlugin(name, change);
  const saved = res.ok ? res.data.plugins?.find((plugin) => plugin.name === name) : undefined;
  if (saved) return saved;
  const refusal = res.ok ? copy.sync.error : res.offline ? words.stillOffline : res.error;
  toast(refusal, { tone: "error", detail: words.notSaved });
  return undefined;
}

export async function signIn(name: string): Promise<void> {
  const res = await startSignIn(name);
  const url = res.ok ? res.data.url : undefined;
  if (url) return window.location.assign(url);
  const refusal = res.ok ? copy.sync.error : res.offline ? words.stillOffline : res.error;
  toast(refusal, { tone: "error" });
}

export async function copyLine(
  name: string,
  { key, label, value = "" }: PluginField,
  send: SendPlugin,
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    toast(words.copyFailed(label), { tone: "error" });
    return false;
  }
  const saved = await send(name, { copied: key });
  if (!saved) return false;
  const isOld = saved.setup.find((field) => field.key === key)?.value !== value;
  if (isOld) toast(words.lineChanged(label), { tone: "error" });
  else toast(words.copied(label));
  return !isOld;
}
