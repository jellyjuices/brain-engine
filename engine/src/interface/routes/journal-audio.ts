import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { journalFor } from "../../capture/journal.ts";
import { phoneMark } from "../../capture/pull.ts";
import { changeFiles } from "../../core/log.ts";
import { writeNote } from "../../core/files.ts";
import { str } from "../../core/notes.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, existingNote, safeNotePath } from "../server-context.ts";
import { readAudio } from "./voice.ts";
import type { Ctx } from "../server-context.ts";

export const AUDIO_TYPES = {
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
} as const;

const EXT_MAP: Record<string, string> = {
  webm: "audio/webm",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
};

export async function saveAudioRoute(c: Ctx): Promise<{ path: string; audio: string }> {
  const rawId = c.url.searchParams.get("client_id");
  if (!rawId) throw new HttpError(400, "Say which entry the recording is for.");
  const clientId = rawId;
  if (!c.req) throw new HttpError(400, "Send the recording as the body.");
  const rawType = c.req.headers["content-type"];
  const type = rawType?.split(";")[0]?.trim();
  if (!type || !(type in AUDIO_TYPES))
    throw new HttpError(415, "Send a webm, mp4 or ogg recording.");
  const entry = journalFor(c.root, phoneMark(clientId));
  if (!entry) throw new HttpError(404, "No journal entry for that recording.");
  const audio = await readAudio(c.req);
  const ext = AUDIO_TYPES[type as keyof typeof AUDIO_TYPES];
  const base = entry.path.replace(/^journal\//, "").replace(/\.md$/, "");
  const audioPath = `journal/audio/${base}.${ext}`;
  const fullDir = join(c.root, "journal", "audio");
  mkdirSync(fullDir, { recursive: true });
  const fullPath = join(c.root, audioPath);
  writeFileSync(fullPath, audio);
  const fullEntryPath = entry.path;
  afterWrite(c.root, () =>
    changeFiles(c.root, [fullEntryPath], `audio ${fullEntryPath}`, () => {
      const note = existingNote(c.root, fullEntryPath);
      const newMeta = { ...note.meta, audio: audioPath };
      writeNote(c.root, fullEntryPath, newMeta, note.body);
    }),
  );
  return { path: fullEntryPath, audio: audioPath };
}

export function readAudioRoute(c: Ctx): { type: string; audio: string } {
  const rawPath = c.url.searchParams.get("path");
  if (!rawPath) throw new HttpError(400, "Say which entry to read.");
  const path = safeNotePath(rawPath, false);
  const note = existingNote(c.root, path);
  const audioPath = str(note.meta.audio);
  if (!audioPath || !audioPath.startsWith("journal/audio/"))
    throw new HttpError(404, "This entry has no recording.");
  const fullPath = join(c.root, audioPath);
  if (!existsSync(fullPath)) throw new HttpError(404, "This entry has no recording.");
  const ext = audioPath.split(".").pop() ?? "";
  const type = EXT_MAP[ext];
  if (!type) throw new HttpError(404, "This entry has no recording.");
  const data = readFileSync(fullPath);
  return { type, audio: data.toString("base64") };
}
