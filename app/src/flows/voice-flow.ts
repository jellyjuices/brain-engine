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

async function failed(): Promise<null> {
  toast(copy.voice.failed, { tone: "error" });
  return null;
}

export async function voiceText(recording: Recording, date = todayIso()): Promise<string | null> {
  const wav = await recording
    .stop()
    .then(toWav)
    .catch(() => null);
  if (!wav) return failed();
  const said = await sendVoice(wav);
  if (said.ok) {
    const text = spokenText(said.data);
    if (!text) toast(copy.voice.empty);
    return text || null;
  }
  if (!said.offline) return failed();
  await queueVoice(wav, date);
  toast(copy.voice.keptOffline, { tone: "offline" });
  return null;
}
