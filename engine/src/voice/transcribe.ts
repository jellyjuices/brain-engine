import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import { configValue } from "../core/home.js";

const execFileAsync = promisify(execFile);

export function voiceReady(): boolean {
  const bin = process.env.BRAIN_WHISPER_BIN || configValue("BRAIN_WHISPER_BIN");
  const model = process.env.BRAIN_WHISPER_MODEL || configValue("BRAIN_WHISPER_MODEL");
  if (!bin || !model) return false;
  if (!existsSync(bin)) return false;
  if (!existsSync(model)) return false;
  return true;
}

export async function transcribe(audioPath: string): Promise<string> {
  if (!voiceReady()) {
    throw new Error("Voice is not set up");
  }
  const bin = process.env.BRAIN_WHISPER_BIN || configValue("BRAIN_WHISPER_BIN")!;
  const model = process.env.BRAIN_WHISPER_MODEL || configValue("BRAIN_WHISPER_MODEL")!;
  const result = await execFileAsync(bin, ["-m", model, "-f", audioPath, "-nt", "-np"]);
  const lines = result.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines.join(" ");
}
