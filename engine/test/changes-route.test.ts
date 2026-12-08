import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { changesRoute } from "../src/interface/server-reads.ts";
import { makeBrain } from "./fixture.ts";
import { loadAll } from "../src/core/files.ts";
import type { Ctx } from "../src/interface/server-context.ts";
import { HttpError } from "../src/interface/server-auth.ts";

function makeCtx(root: string, path: string | null): Ctx {
  const url = new URL("http://localhost/api/changes");
  if (path) url.searchParams.set("path", path);
  return {
    root,
    url,
    body: {},
    caller: "test",
  } as unknown as Ctx;
}

test("changesRoute returns lines, since and after for a subject", () => {
  const root = makeBrain();
  const notePath = "topics/sleep.md";
  writeFileSync(
    join(root, notePath),
    "---\ntype: Topic\ntitle: Sleep\ndescription: Sleep.\n---\n\n# Notes\n\n- 2026-01-01 \u00b7 Started tracking sleep.\n- 2026-01-05 \u00b7 by qwen \u00b7 Added tips.\n- 2026-01-10 \u00b7 Better routine.\n",
  );
  const notes = loadAll(root);
  const ctx = makeCtx(root, notePath);
  const result = changesRoute(ctx);
  assert.ok(Array.isArray(result.lines));
  assert.ok(result.lines.length > 0);
  assert.equal(result.lines[0].date, "2026-01-10");
  assert.equal(result.since, "2026-01-10");
  assert.equal(result.after, 0);
});

test("changesRoute returns 400 when path is missing", () => {
  const root = makeBrain();
  const ctx = makeCtx(root, null);
  assert.throws(() => changesRoute(ctx), (e: unknown) => {
    assert.ok(e instanceof HttpError);
    assert.equal((e as HttpError).status, 400);
    return true;
  });
});

test("changesRoute returns 404 when the path is unknown", () => {
  const root = makeBrain();
  const ctx = makeCtx(root, "nonexistent.md");
  assert.throws(() => changesRoute(ctx), (e: unknown) => {
    assert.ok(e instanceof HttpError);
    assert.equal((e as HttpError).status, 404);
    return true;
  });
});
