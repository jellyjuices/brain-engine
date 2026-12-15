import { base64ToBytes, bytesToBase64 } from "@/lib/platform/base64.ts";
import { WAV_TYPE } from "@/lib/platform/wav.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { api, type ApiResult } from "./api.ts";
import { enqueue, registerHandler, type OutboxItem } from "./outbox.ts";

const VOICE_KIND = "voice";
const VOICE_AUDIO_KIND = "voice-audio";

export interface VoiceAudioPayload {
  client_id: string;
  audio: string;
  type: string;
}

export interface VoicePayload {
  audio: string;
  date: string;
  original?: string;
  originalType?: string;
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

export function sendRecording(clientId: string, recording: Blob): Promise<ApiResult> {
  return api(`/api/journal/audio?client_id=${encodeURIComponent(clientId)}`, {
    raw: recording,
  });
}

export function spokenText(data: { text?: unknown }): string {
  return typeof data.text === "string" ? data.text.trim() : "";
}

export async function queueVoice(
  wav: Blob,
  date: string,
  original?: Blob,
): Promise<OutboxItem<VoicePayload>> {
  const audio = bytesToBase64(new Uint8Array(await wav.arrayBuffer()));
  if (original) {
    const origAudio = bytesToBase64(new Uint8Array(await original.arrayBuffer()));
    return enqueue(VOICE_KIND, { audio, date, original: origAudio, originalType: original.type });
  }
  return enqueue(VOICE_KIND, { audio, date });
}

export async function queueVoiceAudio(
  clientId: string,
  recording: Blob,
): Promise<OutboxItem<VoiceAudioPayload>> {
  const audio = bytesToBase64(new Uint8Array(await recording.arrayBuffer()));
  return enqueue(VOICE_AUDIO_KIND, { client_id: clientId, audio, type: recording.type });
}

async function sendKeptVoice(item: OutboxItem): Promise<ApiResult> {
  const payload = item.payload as VoicePayload;
  const { audio, date, original } = payload;
  if (original) {
    const said = await sendVoice(new Blob([base64ToBytes(audio)], { type: WAV_TYPE }));
    if (!said.ok) return said;
    const text = spokenText(said.data);
    if (!text) return said;
    const journal = await api("/api/journal", {
      body: { title: "", text, date, client_id: item.id },
    });
    if (!journal.ok) return journal;
    return sendRecording(
      item.id,
      new Blob([base64ToBytes(original)], { type: payload.originalType! }),
    );
  }
  const said = await sendVoice(new Blob([base64ToBytes(audio)], { type: WAV_TYPE }));
  if (!said.ok) return said;
  const text = spokenText(said.data);
  if (!text) return said;
  return api("/api/journal", { body: { title: "", text, date, client_id: item.id } });
}

async function sendVoiceAudio(item: OutboxItem): Promise<ApiResult> {
  const payload = item.payload as VoiceAudioPayload;
  return sendRecording(
    payload.client_id,
    new Blob([base64ToBytes(payload.audio)], { type: payload.type }),
  );
}

export function registerVoiceWrite() {
  registerHandler(VOICE_KIND, sendKeptVoice);
  registerHandler(VOICE_AUDIO_KIND, sendVoiceAudio);
}
