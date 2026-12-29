import { copy } from "@/content/index.ts";
import { api } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

export const STORAGE_PARTS = ["recordings", "files", "notes"] as const;
export type Storage = Record<(typeof STORAGE_PARTS)[number], number>;

export interface PluginFault {
  name: string;
  title: string;
  fix?: string;
}

export const RESTART_POLL_MS = 2000;
export const RESTART_LIMIT_MS = 60_000;

function isStorage(data: unknown): data is Storage {
  const sizes = data as Partial<Storage> | null | undefined;
  return STORAGE_PARTS.every((part) => typeof sizes?.[part] === "number");
}

export async function fetchStorage(): Promise<Loaded<Storage>> {
  const res = await api("/api/storage");
  if (!res.ok) return failed(res);
  return isStorage(res.data) ? { kind: "ready", data: res.data } : { kind: "error" };
}

export async function restartServer(): Promise<string | undefined> {
  const res = await api("/api/restart", { method: "POST" });
  if (res.ok) return undefined;
  return res.offline ? copy.settings.updateNotSent : res.error;
}

function wait(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

export async function serverComesBack(): Promise<boolean> {
  let isLate = false;

  async function askUntilLate(): Promise<boolean> {
    while (!isLate) {
      await wait(RESTART_POLL_MS);
      const res = await api("/api/update");
      if (res.ok || !res.offline) return true;
    }
    return false;
  }

  async function giveUp(): Promise<boolean> {
    await wait(RESTART_LIMIT_MS);
    isLate = true;
    return false;
  }

  return Promise.race([askUntilLate(), giveUp()]);
}
