import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { transcribe, voiceReady } from "../../voice/transcribe.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";

export const MAX_AUDIO = 25 * 1024 * 1024;

const TOO_BIG = "That recording is too big. The limit is 25 MB.";

export async function readAudio(req: IncomingMessage): Promise<Buffer> {
  if (Number(req.headers["content-length"] ?? 0) > MAX_AUDIO) throw new HttpError(413, TOO_BIG);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_AUDIO) throw new HttpError(413, TOO_BIG);
    chunks.push(chunk as Buffer);
  }
  if (!size) throw new HttpError(400, "Send the recording as the body.");
  return Buffer.concat(chunks);
}

export function voiceStatusRoute(): { ready: boolean } {
  return { ready: voiceReady() };
}

export async function voiceRoute(c: Ctx): Promise<{ text: string }> {
  if (!voiceReady()) throw new HttpError(503, "Voice is not set up on the home server.");
  if (!c.req) throw new HttpError(400, "Send the recording as the body.");
  const audio = await readAudio(c.req);
  const dir = mkdtempSync(join(tmpdir(), "brain-voice-"));
  try {
    const file = join(dir, "audio.wav");
    writeFileSync(file, audio, { mode: 0o600 });
    return { text: await transcribe(file) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
