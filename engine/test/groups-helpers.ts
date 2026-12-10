import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setLensPrivacy } from "../src/intake/lenses.ts";
import { addThread } from "../src/intake/threads.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";
import { type FakeHelper, fakeHelper, helperOff, helperOn } from "./helper-fake.ts";
import { type Api, startApi } from "./api-helpers.ts";

export const SHED = "projects/garden-shed.md";
export const ALEX = "people/alex-sample.md";
export const QUESTION = "What takes up room in your head right now?";
export const LINE = "The garden shed build.";
export const RAW = "The garden shed is half built. I need to buy cedar boards on Friday. Alex Sample has the permit forms. I feel calm when I work on the shed. One day I want to build a cabin.";

export const SUMMARY = {
  todos: [{ text: "Order lumber on Friday", when: "someday", into: SHED, check: false, from: "I need to buy cedar boards on Friday." }],
  facts: [{ text: "Alex has the permit forms", into: ALEX, check: false, from: "Alex Sample has the permit forms." }],
  notes: [{ text: "I feel calm when I work on the shed", about: "working on it", into: SHED, check: false, from: "I feel calm when I work on the shed." }],
  questions: [],
  goal_ideas: [{ text: "Build a cabin", from: "One day I want to build a cabin." }],
  care: false,
};

export const EMPTY = { todos: [], facts: [], notes: [], questions: [], goal_ideas: [], care: false };

export interface Setup {
  api: Api;
  fake: FakeHelper;
}

export async function helperApi(t: { after: (fn: () => void) => void }, on = true): Promise<Setup> {
  const fake = await fakeHelper();
  t.after(fake.close);
  if (on) helperOn(fake.url);
  else helperOff();
  const api = await startApi();
  t.after(api.close);
  return { api, fake };
}

export function askAbout(root: string, lens: string, privacy: "full" | "headline", question = QUESTION): void {
  addThread(root, { question, lens });
  setLensPrivacy(root, lens, privacy);
}

export const saveAnswer = (api: Api, question = QUESTION, line = LINE, auth?: string) => api.call("POST", "/api/intake/save", { lens: "now", question, line, raw: RAW }, auth);

export async function runJobs(root: string): Promise<void> {
  startJobs(root);
  await idleJobs(root);
}

export const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
export const lineWith = (root: string, path: string, words: string) => read(root, path).split("\n").find((l) => l.includes(words));
export const dayless = (line: string | undefined) => line?.replace(/^- \d{4}-\d{2}-\d{2}/, "- DAY");
export const userPrompt = (fake: FakeHelper): string => fake.seen.filter((s) => s.path === "/v1/chat/completions")[0].body.messages[1].content;
