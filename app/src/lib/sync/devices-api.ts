import { isoDay } from "@shared/todos/dates.ts";
import { copy } from "@/content/index.ts";
import { daysTo, relative } from "@/lib/notes/facts.ts";
import type { DeviceType } from "@/lib/notes/kinds.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

const DEVICES = "/api/devices";
const NOT_ONLINE = 409;
const YESTERDAY = -1;

export type DeviceRun = "linking" | "deleting" | "notDeleted";

export interface LinkedDevice {
  id: string;
  name: string;
  type: DeviceType;
  linked: string;
  seen: string;
  current?: boolean;
  run?: DeviceRun;
}

interface DeviceAnswer {
  id: string;
  name: string;
  type: DeviceType | null;
  created_at: number;
  last_seen: number;
  current: boolean;
}

function dayWords(seconds: number): string {
  const day = isoDay(new Date(seconds * 1000));
  const days = Math.min(daysTo(day), 0);
  return days < YESTERDAY ? niceDate(day) : relative(days);
}

function toLinked(answer: DeviceAnswer): LinkedDevice {
  return {
    id: answer.id,
    name: answer.name || copy.devices.newName,
    type: answer.type ?? "laptop",
    linked: dayWords(answer.created_at),
    seen: dayWords(answer.last_seen),
    current: answer.current,
    run: answer.name ? undefined : "linking",
  };
}

export async function fetchDevices(): Promise<Loaded<LinkedDevice[]>> {
  const res = await api<{ devices?: DeviceAnswer[] }>(DEVICES);
  if (!res.ok) return !res.offline && res.status === NOT_ONLINE ? { kind: "missing" } : failed(res);
  if (!res.data.devices) return { kind: "error" };
  const devices = res.data.devices.map(toLinked);
  const mine = devices.filter(({ current }) => current);
  if (!mine.length && !onHomeServer()) return { kind: "missing" };
  return { kind: "ready", data: [...mine, ...devices.filter(({ current }) => !current)] };
}

function devicePath(id: string): string {
  return `${DEVICES}/${encodeURIComponent(id)}`;
}

export function renameDevice(id: string, name: string): Promise<ApiResult> {
  return api(devicePath(id), { method: "PATCH", body: { name } });
}

export function deleteDevice(id: string): Promise<ApiResult> {
  return api(devicePath(id), { method: "DELETE" });
}
