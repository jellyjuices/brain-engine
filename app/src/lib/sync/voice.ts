import { base64ToBytes, bytesToBase64 } from "@/lib/platform/base64.ts";
import { WAV_TYPE } from "@/lib/platform/wav.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { api, type ApiResult } from "./api.ts";
import { enqueue, registerHandler, type OutboxItem } from "./outbox.ts";

const VOICE_KIND = "voice";

export interface VoicePayload {
  audio: string;
  date: string;
}

export function knownVoiceReady(): boolean {
  return localStorage.getItem(LOCAL.voiceReady) === "true";
}

export async function checkVoiceReady(): Promise<boolean> {
  const res = await api<{ ready?: unknown }>("/api/voice", { quiet401: true });
  if (!res.ok) return knownVoiceReady();
  const ready = res.data.ready === true;
  localStorage.setItem(LOCAL.voiceReady, String(ready));
  return ready;
}

export function sendVoice(wav: Blob): Promise<ApiResult<{ text?: unknown }>> {
  return api<{ text?: unknown }>("/api/voice", { raw: wav });
}

export function spokenText(data: { text?: unknown }): string {
  return typeof data.text === "string" ? data.text.trim() : "";
}

export async function queueVoice(wav: Blob, date: string): Promise<OutboxItem<VoicePayload>> {
  const audio = bytesToBase64(new Uint8Array(await wav.arrayBuffer()));
  return enqueue<VoicePayload>(VOICE_KIND, { audio, date });
}

async function sendKeptVoice(item: OutboxItem): Promise<ApiResult> {
  const { audio, date } = item.payload as VoicePayload;
  const said = await sendVoice(new Blob([base64ToBytes(audio)], { type: WAV_TYPE }));
  if (!said.ok) return said;
  const text = spokenText(said.data);
  if (!text) return said;
  return api("/api/journal", { body: { title: "", text, date, client_id: item.id } });
}

export function registerVoiceWrite() {
  registerHandler(VOICE_KIND, sendKeptVoice);
}
