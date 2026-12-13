import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";
import { parseOpenLine, openLinesIn, closedLine } from "../shared/line/open.ts";

const SHED = "projects/garden-shed.md";

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

test("parseOpenLine extracts date and text from an open line with suffix", async (t) => {
  const result = parseOpenLine("- 2026-12-10 · open · Should the shed hold a workbench? · by qwen");
  assert.deepEqual(result, { line: "- 2026-12-10 · open · Should the shed hold a workbench? · by qwen", date: "2026-12-10", text: "Should the shed hold a workbench?" });
});

test("parseOpenLine returns undefined for a plain note line", async (t) => {
  assert.equal(parseOpenLine("- 2026-12-10 · The roof is cedar"), undefined);
});

test("parseOpenLine returns undefined for a to-do line", async (t) => {
  assert.equal(parseOpenLine("- [ ] Buy cedar boards · due 2026-12-10"), undefined);
});

test("openLinesIn skips an open line under To-dos and lists the one under Notes", async (t) => {
  const body = `---\ntitle: Test\n---\n\n# To-dos\n\n- 2026-12-10 · open · Under todos\n\n# Notes\n\n- 2026-12-10 · open · Under notes\n`;
  const result = openLinesIn(body);
  assert.equal(result.length, 1);
  assert.equal(result[0].text, "Under notes");
});

test("closedLine replaces open with done and keeps suffixes", async (t) => {
  const result = closedLine("- 2026-12-10 · open · Should the shed hold a workbench? · by qwen", "2026-12-12");
  assert.equal(result, "- 2026-12-10 · done 2026-12-12 · Should the shed hold a workbench? · by qwen");
});

test("close-question closes an open line, logs, and undoes", async (t) => {
  const api = await apiFor(t);
  const openLine = "- 2026-12-10 · open · Should the shed hold a workbench?";
  const note = read(api.root, SHED);
  const withOpen = note.replace("# Notes\n", `# Notes\n\n${openLine}\n`);
  writeFileSync(join(api.root, SHED), withOpen);
  process.env.BRAIN_TODAY = "2026-12-12";
  t.after(() => {
    delete process.env.BRAIN_TODAY;
  });
  const res = await api.call("POST", "/api/close-question", { path: SHED, line: openLine });
  assert.equal(res.status, 200);
  assert.ok(res.data.undo_id);
  assert.match(read(api.root, SHED), /done 2026-12-12 · Should the shed hold a workbench\?/);
  assert.doesNotMatch(read(api.root, SHED), /open · Should the shed hold a workbench\?/);
  const undo = await api.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.equal(undo.status, 200);
  assert.match(read(api.root, SHED), /open · Should the shed hold a workbench\?/);
});

test("close-question rejects a plain note line with 400", async (t) => {
  const api = await apiFor(t);
  const note = read(api.root, SHED);
  const withOpen = note.replace("# Notes\n", `# Notes\n\n- 2026-12-10 · The roof is cedar\n`);
  writeFileSync(join(api.root, SHED), withOpen);
  const res = await api.call("POST", "/api/close-question", { path: SHED, line: "- 2026-12-10 · The roof is cedar" });
  assert.equal(res.status, 400);
  assert.match(res.data.error, /open question/);
  assert.doesNotMatch(read(api.root, SHED), /done/);
});

test("close-question rejects an unknown path with 404", async (t) => {
  const api = await apiFor(t);
  const res = await api.call("POST", "/api/close-question", { path: "projects/nobody.md", line: "- 2026-12-10 · open · x" });
  assert.equal(res.status, 404);
});

test("close-question rejects a line not in the note with 400", async (t) => {
  const api = await apiFor(t);
  const res = await api.call("POST", "/api/close-question", { path: SHED, line: "- 2026-12-10 · open · Not here" });
  assert.equal(res.status, 400);
  assert.match(res.data.error, /not in/);
});
