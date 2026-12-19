import { api, type ApiResult } from "./api.ts";
import { base64ToBytes } from "@/lib/platform/base64.ts";

export async function fetchRecording(path: string): Promise<Blob | null> {
  const res = await api<{ type?: unknown; audio?: unknown }>(
    `/api/journal/audio?path=${encodeURIComponent(path)}`,
  );
  if (!res.ok) return null;
  const { type, audio } = res.data;
  if (typeof type === "string" && typeof audio === "string") {
    return new Blob([base64ToBytes(audio)], { type });
  }
  return null;
}
