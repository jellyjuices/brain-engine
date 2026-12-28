import { isPrivateWord, uniqueWords } from "../../../shared/locked/index.ts";
import { isWordList, type Privacy, type PrivacyChange, readPrivacy, savePrivacy } from "../../core/privacy.ts";
import { sendVectorsAgain, updateIndex } from "../../core/search.ts";
import { pauseJobs, resumeJobs } from "../../helper/worker.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";

const FIELDS = ["ai", "words"];

export const getPrivacy = (): Privacy => readPrivacy();

function changeOf(body: Record<string, unknown>): PrivacyChange {
  const names = Object.keys(body);
  if (!names.length || names.some((name) => !FIELDS.includes(name))) throw new HttpError(400, `Send "ai", "words" or both, and nothing else.`);
  if ("ai" in body && typeof body.ai !== "boolean") throw new HttpError(400, `"ai" must be true or false.`);
  if ("words" in body && !isWordList(body.words)) throw new HttpError(400, `"words" must be a list of text.`);
  return "words" in body ? { ...body, words: checkedWords(body.words as string[]) } : body;
}

function checkedWords(words: string[]): string[] {
  if (!words.every(isPrivateWord)) throw new HttpError(400, "A word has 2 to 60 letters.");
  return uniqueWords(words);
}

function changed(before: Privacy, change: PrivacyChange): Privacy {
  const isWhole = change.ai !== undefined && change.words !== undefined;
  if (before.broken && !isWhole) throw new HttpError(409, "The privacy file on your home server cannot be read. AI stays off until you correct it.");
  return { ai: before.ai, words: before.words, ...change };
}

export function putPrivacy(c: Ctx): Privacy {
  const before = readPrivacy();
  const after = changed(before, changeOf(c.body));
  const turnsOn = after.ai && !before.ai;
  if (turnsOn) sendVectorsAgain(c.root);
  const saved = savePrivacy(after);
  const hasNewWords = JSON.stringify(after.words) !== JSON.stringify(before.words);
  if (hasNewWords) updateIndex(c.root);
  if (!after.ai || hasNewWords) pauseJobs(c.root);
  if (turnsOn || hasNewWords) resumeJobs(c.root);
  return saved;
}
