import { type Draft, draftNote } from "../../capture/actions.ts";
import { loadAll } from "../../core/files.ts";
import { titleOf, typeOf } from "../../core/notes.ts";
import { fold } from "../../../shared/search/fold.ts";
import { SUBJECT_TYPES } from "../../reports/card.ts";
import { HttpError } from "../server-auth.ts";
import { asUserError, type Ctx, text } from "../server-context.ts";

const NEW_KINDS = SUBJECT_TYPES.filter((t) => t !== "Note" && t !== "Lens");
const MAX_NAME = 80;

export interface NewSubject {
  into: string;
  draft?: Draft;
}

export function subjectFor(root: string, raw: unknown, field: string): NewSubject {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new HttpError(400, `"${field}" must be an object with a type and a name.`);
  const fields = raw as Record<string, unknown>;
  const type = text(fields.type, `${field}.type`)!;
  if (!NEW_KINDS.includes(type)) throw new HttpError(400, `"${field}.type" must be one of: ${NEW_KINDS.join(", ")}.`);
  const name = text(fields.name, `${field}.name`)!.trim().replace(/\s+/g, " ");
  if (!name) throw new HttpError(400, `Missing "${field}.name".`);
  if (name.length > MAX_NAME) throw new HttpError(400, `A name can be ${MAX_NAME} characters at most.`);
  const same = loadAll(root).find((n) => typeOf(n) === type && fold(titleOf(n)) === fold(name));
  if (same) return { into: same.path };
  const draft = asUserError(() => draftNote(root, type, name, { description: "Added from your device." }));
  return { into: draft.rel, draft };
}

export function newSubjectOf(c: Ctx): NewSubject | undefined {
  const raw = c.body.new;
  if (raw === undefined || raw === null) return undefined;
  if (c.caller === "agent") throw new HttpError(400, `A helper cannot use "new". Make the note first, then sort into it.`);
  if (c.body.into !== undefined || c.body.bits !== undefined) throw new HttpError(400, `Pass "new", or "into" or "bits", not both.`);
  return subjectFor(c.root, raw, "new");
}
