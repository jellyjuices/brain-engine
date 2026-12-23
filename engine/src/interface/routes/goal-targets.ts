import type { RowInput } from "../../todos/goal-target-rows.ts";
import { removeTarget, saveTarget } from "../../todos/goal-target-save.ts";
import { addTargets, crossOff } from "../../todos/goal-targets.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, text, textList, type Ctx } from "../server-context.ts";
import { goalPath } from "./goals.ts";

const givenText = (value: unknown, name: string) => text(value, name, value !== undefined);

function rowsOf(raw: unknown): RowInput[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) throw new HttpError(400, `"rows" must be a list.`);
  return raw.map((row: unknown) => {
    if (!row || typeof row !== "object") throw new HttpError(400, `Each row must be an object with "text".`);
    const { text: words, was } = row as Record<string, unknown>;
    return { text: text(words, "text")!, was: givenText(was, "was") };
  });
}

function addTextsRoute(c: Ctx, path: string) {
  const texts = textList(c.body.texts, "texts");
  if (!texts?.length) throw new HttpError(400, `Missing "texts".`);
  return afterWrite(c.root, () => asUserError(() => addTargets(c.root, path, texts)));
}

export function targetsRoute(c: Ctx) {
  const path = goalPath(c.root, c.body.path, "path");
  if (c.body.texts !== undefined) return addTextsRoute(c, path);
  if (c.body.remove !== undefined && typeof c.body.remove !== "boolean") throw new HttpError(400, `"remove" must be true or false.`);
  if (c.body.remove) {
    const name = text(c.body.was, "was")!;
    return afterWrite(c.root, () => asUserError(() => removeTarget(c.root, path, name)));
  }
  const target = { text: text(c.body.text, "text")!, was: givenText(c.body.was, "was"), rows: rowsOf(c.body.rows) };
  return afterWrite(c.root, () => asUserError(() => saveTarget(c.root, path, target)));
}

export function crossOffRoute(c: Ctx) {
  const path = goalPath(c.root, c.body.path, "path");
  const target = text(c.body.text, "text")!;
  const row = givenText(c.body.row, "row");
  return afterWrite(c.root, () => asUserError(() => crossOff(c.root, path, target, row)));
}
