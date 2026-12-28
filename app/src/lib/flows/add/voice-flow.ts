import { toast } from "@/components/toast/toast-store.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { startRecording, type Recording } from "@/lib/platform/recorder.ts";
import { toWav } from "@/lib/platform/wav.ts";
import { queueVoice, sendVoice, spokenText } from "@/lib/sync/voice.ts";
import { copy } from "@/content/index.ts";

export async function startVoice(): Promise<Recording | null> {
  try {
    return await startRecording();
  } catch {
    toast(copy.voice.micOff, { tone: "error" });
    return null;
  }
}

export async function liveText(recording: Recording): Promise<string> {
  try {
    const piece = await recording.piece();
    const wav = piece && (await toWav(piece));
    const said = wav && (await sendVoice(wav, true));
    return said && said.ok ? spokenText(said.data) : "";
  } catch {
    return "";
  }
}

async function failed(): Promise<null> {
  toast(copy.voice.failed, { tone: "error" });
  return null;
}

export async function voiceText(
  recording: Recording,
  date = todayIso(),
): Promise<{ text: string; audio: Blob } | null> {
  const audio = await recording.stop().catch(() => null);
  const wav = audio && (await toWav(audio).catch(() => null));
  if (!audio || !wav) return failed();
  const said = await sendVoice(wav);
  if (said.ok) {
    const text = spokenText(said.data);
    if (!text) toast(copy.voice.empty);
    return text ? { text, audio } : null;
  }
  if (!said.offline) return failed();
  await queueVoice(wav, date, audio);
  toast(copy.voice.keptOffline, { tone: "offline" });
  return null;
}
