import { whenFrom } from "../../capture/file.ts";
import type { PendingItem } from "../../capture/pull.ts";
import { isOwnerWriter } from "../../core/owner.ts";
import { isPriority, type Priority } from "../../../shared/line/index.ts";
import { isTagWord } from "../../../shared/tags/index.ts";
import { HttpError, MAX_CAPTURE } from "../server-auth.ts";
import { type Ctx, existingNote, safeNotePath, text, textList } from "../server-context.ts";

const AGENT_BY = "agent";
const ADD_KINDS = ["todo", "journal", "fact", "feeling"] as const;

type AddKind = (typeof ADD_KINDS)[number];
type ItemKind = PendingItem["kind"];

export function writer(c: Ctx): string | undefined {
  if (c.caller !== "agent") return undefined;
  const by = text(c.body.by, "by", false)?.trim();
  return by && !isOwnerWriter(by) ? by : AGENT_BY;
}

export const noteList = (v: unknown, name: string) => textList(v, name)?.map((p) => safeNotePath(p, true));

export function addText(c: Ctx): string {
  const said = text(c.body.text, "text")!.trim();
  if (!said) throw new HttpError(400, `Missing "text".`);
  if (Buffer.byteLength(said) > MAX_CAPTURE) throw new HttpError(413, "An add can be 64 KB at most.");
  return said;
}

export function addKind(c: Ctx): AddKind | undefined {
  const kind = text(c.body.kind, "kind", false);
  if (kind && !(ADD_KINDS as readonly string[]).includes(kind)) throw new HttpError(400, `"kind" must be one of: ${ADD_KINDS.join(", ")}.`);
  return kind as AddKind | undefined;
}

function whenWord(c: Ctx): string | undefined {
  const when = text(c.body.when, "when", false);
  if (when && !whenFrom(when)) throw new HttpError(400, `"when" is not a day I know.`);
  return when;
}

function priorityOf(raw: unknown): Priority | undefined {
  const value = text(raw, "priority", false);
  if (value === undefined || isPriority(value)) return value;
  throw new HttpError(400, `"priority" must be high or low.`);
}

function checkInto(c: Ctx, kind: ItemKind, into: string | undefined): void {
  if (kind !== "fact" && kind !== "feeling") return;
  if (!into) throw new HttpError(400, `A ${kind} needs "into".`);
  existingNote(c.root, safeNotePath(into, true));
}

function fromNote(c: Ctx): string | undefined {
  const from = text(c.body.from, "from", false);
  if (from) existingNote(c.root, safeNotePath(from, false));
  return from;
}

function tagWordsOf(c: Ctx): string[] | undefined {
  const tags = textList(c.body.tags, "tags");
  const bad = tags?.find((tag) => !isTagWord(tag));
  if (bad !== undefined) throw new HttpError(400, `"${bad}" is not a tag. Use letters, numbers and dashes.`);
  return tags;
}

function aboutOf(c: Ctx): Pick<PendingItem, "side" | "about"> {
  const side = typeof c.body.about === "string" ? c.body.about.trim() || undefined : undefined;
  return { side, about: side ? undefined : noteList(c.body.about, "about") };
}

export function addItem(c: Ctx, said: string, clientId: string, kind: ItemKind): PendingItem {
  const when = whenWord(c);
  const into = text(c.body.into, "into", false);
  const priority = priorityOf(c.body.priority);
  checkInto(c, kind, into);
  const from = fromNote(c);
  return {
    client_id: clientId,
    text: said,
    tags: tagWordsOf(c),
    created_at: text(c.body.created_at, "created_at", false),
    into,
    kind,
    when,
    ...aboutOf(c),
    people: noteList(c.body.people, "people"),
    by: writer(c),
    priority,
    from,
    toward: text(c.body.toward, "toward", false),
  };
}
