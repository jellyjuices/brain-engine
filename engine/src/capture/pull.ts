import { readFileSync } from "node:fs";
import { join } from "node:path";
import { configDir } from "../core/home.ts";
import { capture } from "./actions.ts";
import { fileInto, splitPrefix, subjectsNamed, whenFrom, type When } from "./file.ts";
import { GENERAL, pickedHome, withoutTags, withPickedTags } from "./picked.ts";
import { tagsInLine } from "../../shared/tags/index.ts";
import { inlineParts, type Priority } from "../../shared/line/index.ts";
import { guessHome, type SortGuess } from "../../shared/sort/index.ts";
import { guessFor, sortSubjects } from "../sort/guess.ts";
import type { Embedder } from "../core/embed.ts";
import { DIRS, extractLinks, folderOf, localStamp, type Note, typeOf } from "../core/notes.ts";
import { personNamed } from "../todos/when-words.ts";
import { aiView, isHiddenPath, seeingAll } from "../core/ai-view.ts";
import { loadAll } from "../core/files.ts";
import { readLog } from "../core/log.ts";
import { change } from "../todos/undo.ts";
import { linkBack } from "../helper/group-file.ts";

export interface RelayConfig {
  url: string;
  token: string;
}

export interface PendingItem {
  client_id: string;
  created_at?: string;
  text: string;
  tags?: string[];
  into?: string;
  about?: string[];
  people?: string[];
  by?: string;
  kind?: "todo" | "fact" | "feeling";
  when?: string;
  side?: string;
  priority?: Priority;
  from?: string;
  toward?: string;
}

export interface PullResult {
  pulled: number;
  filed: number;
  skipped: number;
  acked: number;
}

export function relayEnvPath(): string {
  return process.env.BRAIN_RELAY_ENV || join(configDir(), "relay.env");
}

export function readRelayConfig(path = relayEnvPath()): RelayConfig | null {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return null;
  }
  const vars: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z_]+)=(.*)$/);
    if (match) vars[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  if (!vars.RELAY_URL || !vars.RELAY_TOKEN) return null;
  return { url: vars.RELAY_URL.replace(/\/+$/, ""), token: vars.RELAY_TOKEN };
}

export async function askRelay(cfg: RelayConfig, path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(cfg.url + path, { ...init, headers: { "X-Relay-Token": cfg.token, "Content-Type": "application/json" } });
}

async function relay(cfg: RelayConfig, path: string, init: RequestInit = {}): Promise<Response> {
  const res = await askRelay(cfg, path, init);
  if (!res.ok) throw new Error(`The relay answered ${res.status} for ${path}`);
  return res;
}

function isPending(x: unknown): x is PendingItem {
  const i = x as PendingItem;
  return !!i && typeof i.client_id === "string" && typeof i.text === "string";
}

function filedNote(notes: Note[], into: unknown): Note | undefined {
  if (typeof into !== "string") return undefined;
  const note = notes.find((x) => x.path === into);
  if (!note || folderOf(note) === "inbox" || folderOf(note) === DIRS.archive || typeOf(note) === "Capture") return undefined;
  return note;
}

const goalAt = (notes: Note[], path: string | undefined) => notes.find((n) => n.path === path && typeOf(n) === "Goal")?.path;

const sortText = (item: PendingItem) => splitPrefix(item.text).text;

const needsGuess = (item: PendingItem) => !item.into && !item.about?.length && !item.people?.length;

export async function guessItem(root: string, item: PendingItem, embedder: Embedder | null): Promise<SortGuess | undefined> {
  return needsGuess(item) ? guessFor(root, loadAll(root), sortText(item), embedder) : undefined;
}

export const phoneMark = (id: string) => `(phone ${id})`;

function defaultWhen(item: PendingItem, text: string): When {
  const dated = !item.kind && inlineParts(text).due;
  return item.kind === "todo" || dated ? { kind: "date" } : { kind: "note" };
}

function whenOfItem(item: PendingItem): { w: When; text: string } {
  const explicit = item.when ? whenFrom(item.when) : undefined;
  if (item.kind === "fact" || item.kind === "feeling") return { w: { kind: "note" }, text: item.text.trim() };
  if (explicit) return { w: explicit, text: item.text.trim() };
  const { when, text } = splitPrefix(item.text);
  return { w: when ?? defaultWhen(item, text), text };
}

function fileOnNote(root: string, notes: Note[], target: Note, item: PendingItem, picked: { with: string[]; re: string[] }, check: boolean): void {
  const { w, text } = whenOfItem(item);
  const hits = subjectsNamed(notes, withoutTags(text)).filter((n) => n.path !== target.path);
  const people = [...new Set([...picked.with, ...hits.filter((n) => typeOf(n) === "Person").map((n) => n.path)])].filter((p) => p !== target.path);
  const re = [...new Set([...picked.re, ...hits.filter((n) => typeOf(n) !== "Person").map((n) => n.path)])].filter((p) => p !== target.path);
  const date = localStamp(item.created_at ?? "").slice(0, 10) || undefined;
  const fromNote = item.from ? notes.find((n) => n.path === item.from) : undefined;
  const from = fromNote ? linkBack(target.path, fromNote) : undefined;
  change(root, target.path, `added to ${target.path}: ${text} ${phoneMark(item.client_id)}`, () => {
    fileInto(root, notes, target.path, text, w, { with: people, re, date, check, priority: item.priority, toward: item.toward, ...(item.kind === "feeling" && { feeling: true, about: item.side }), ...(from && { from }) });
  });
}

export const alreadyFiled = (root: string, id: string) => readLog(root).some((e) => e.msg.endsWith(phoneMark(id)));

function chosenHome(notes: Note[], item: PendingItem, picked: { target?: Note }, guess: SortGuess | undefined): { target?: Note; check: boolean } {
  const chosen = filedNote(notes, item.into) ?? picked.target;
  if (chosen) return { target: chosen, check: false };
  const sorted = guess ?? guessHome(sortText(item), sortSubjects(notes), []);
  return { target: filedNote(notes, sorted.into ?? undefined), check: !sorted.sure };
}

export function hasTagAndWhen(item: PendingItem): boolean {
  const tagged = !!(item.tags?.length || tagsInLine(item.text).length);
  return tagged && !!(item.when ? whenFrom(item.when) : splitPrefix(item.text).when);
}

const hasDate = (item: PendingItem) => !!((item.when && whenFrom(item.when)) || splitPrefix(item.text).when || inlineParts(item.text).due);

const linkedNote = (notes: Note[], text: string) => extractLinks("inbox/new.md", text).map((path) => filedNote(notes, path)).find(Boolean);

const namedNote = (notes: Note[], text: string) =>
  inlineParts(text).names.map((name) => filedNote(notes, (personNamed(notes, name) ?? subjectsNamed(notes, name)[0])?.path)).find(Boolean);

const referencedNote = (notes: Note[], text: string) => linkedNote(notes, text) ?? namedNote(notes, text);

export function hasWhenAndRef(notes: Note[], item: PendingItem): boolean {
  return hasDate(item) && !!referencedNote(notes, item.text);
}

export function saveItem(root: string, raw: PendingItem, guess?: SortGuess, hold = false): { saved: "filed" | "inbox" | "skipped"; path?: string } {
  const item = { ...raw, text: withPickedTags(raw.text, raw.tags), tags: undefined };
  const notes = loadAll(root);
  const everyNote = aiView() ? seeingAll(() => loadAll(root)) : notes;
  const existing = everyNote.find((n) => n.meta.client_id === item.client_id);
  if (existing) return { saved: "skipped", ...(!isHiddenPath(existing.path) && { path: existing.path }) };
  if (alreadyFiled(root, item.client_id)) return { saved: "skipped" };
  const picked = pickedHome(notes, item);
  const ready = hasTagAndWhen(raw);
  const ref = hasWhenAndRef(notes, raw) ? referencedNote(notes, raw.text) : undefined;
  const home = hold && !ready && !ref ? { target: undefined, check: false } : chosenHome(notes, item, { target: picked.target ?? ref }, guess);
  const { target, check } = !home.target && ready ? { target: filedNote(notes, GENERAL), check: false } : home;
  if (target) {
    fileOnNote(root, notes, target, item, picked, check);
    return { saved: "filed", path: target.path };
  }
  const from = item.from ? notes.find((n) => n.path === item.from) : undefined;
  const note = capture(root, { text: item.text, clientId: item.client_id, createdAt: item.created_at, by: item.by, priority: item.priority, from: from?.path, toward: goalAt(notes, item.toward) });
  return { saved: "inbox", path: note.path };
}

export async function pull(root: string, cfg: RelayConfig): Promise<PullResult> {
  const body = (await (await relay(cfg, "/relay/pending")).json()) as { items?: unknown[] };
  const items = (body.items ?? []).filter(isPending);
  const safe: string[] = [];
  let pulled = 0;
  let filed = 0;
  for (const item of items) {
    const { saved } = saveItem(root, item, undefined, true);
    safe.push(item.client_id);
    if (saved !== "skipped") pulled += 1;
    if (saved === "filed") filed += 1;
  }
  if (safe.length) await relay(cfg, "/relay/ack", { method: "POST", body: JSON.stringify({ client_ids: safe }) });
  return { pulled, filed, skipped: safe.length - pulled, acked: safe.length };
}
