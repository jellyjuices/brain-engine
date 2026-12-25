import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";
import { parseOpenLine, openLinesIn, closedLine } from "../shared/line/open.ts";

const SHED = "projects/garden-shed.md";

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

test("an open line gives its date and text, and closes as done with its suffix kept", () => {
  const line = "- 2026-12-10 · open · Should the shed hold a workbench? · by qwen";
  assert.deepEqual(parseOpenLine(line), { line, date: "2026-12-10", text: "Should the shed hold a workbench?" });
  assert.equal(closedLine(line, "2026-12-12"), "- 2026-12-10 · done 2026-12-12 · Should the shed hold a workbench? · by qwen");
  assert.equal(parseOpenLine("- 2026-12-10 · The roof is cedar"), undefined);
});

test("openLinesIn skips an open line under To-dos and lists the one under Notes", async (t) => {
  const body = `---\ntitle: Test\n---\n\n# To-dos\n\n- 2026-12-10 · open · Under todos\n\n# Notes\n\n- 2026-12-10 · open · Under notes\n`;
  const result = openLinesIn(body);
  assert.equal(result.length, 1);
  assert.equal(result[0].text, "Under notes");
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

test("close-question rejects an unknown path, a line that is not there and a line that is not open", async (t) => {
  const api = await apiFor(t);
  const plain = "- 2026-12-10 · The roof is cedar";
  writeFileSync(join(api.root, SHED), read(api.root, SHED).replace("# Notes\n", `# Notes\n\n${plain}\n`));
  const close = (path: string, line: string) => api.call("POST", "/api/close-question", { path, line });
  const unknown = await close("projects/nobody.md", "- 2026-12-10 · open · x");
  const gone = await close(SHED, "- 2026-12-10 · open · Not here");
  const notOpen = await close(SHED, plain);
  assert.deepEqual([unknown.status, gone.status, notOpen.status], [404, 400, 400]);
  assert.match(gone.data.error, /not in/);
  assert.match(notOpen.data.error, /open question/);
  assert.doesNotMatch(read(api.root, SHED), /done/);
});
