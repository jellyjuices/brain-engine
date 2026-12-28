import { relatedLines } from "../../intake/related.ts";
import { yearlyLookBack } from "../../intake/yearly.ts";
import { HttpError } from "../server-auth.ts";
import { asUserError, type Ctx, text } from "../server-context.ts";

const LINES = 8;

function limitOf(v: unknown): number {
  if (v === undefined || v === null) return LINES;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `"limit" must be a whole number, 1 or more.`);
  return n;
}

export function lookBackRoute(c: Ctx) {
  const params = c.url.searchParams;
  const limit = limitOf(params.get("limit"));
  return asUserError(() => yearlyLookBack(c.root, { lens: params.get("lens") ?? undefined, limit }));
}

export function relatedRoute(c: Ctx) {
  const lens = text(c.body.lens, "lens")!.trim();
  const answer = text(c.body.answer, "answer")!;
  const limit = limitOf(c.body.limit);
  return asUserError(() => relatedLines(c.root, lens, answer, { asked: c.body.asked === true, hard: c.body.hard === true, limit }));
}
