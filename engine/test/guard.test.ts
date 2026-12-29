import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { apiBrain, apiFor, TOKEN } from "./api-helpers.ts";
import { BIN, STARTER, TEST_CONFIG } from "./fixture.ts";

const HOOK = join(STARTER, ".claude", "hooks", "guard-reads.sh");
const TOOLS_DIR = mkdtempSync(join(tmpdir(), "brain-guard-"));
symlinkSync(BIN, join(TOOLS_DIR, "brain"));
writeFileSync(join(TOOLS_DIR, "token"), `${TOKEN}\n`);

const privacy = (ai: boolean, words: string[]) => writeFileSync(join(TEST_CONFIG, "privacy.json"), JSON.stringify({ ai, words }));

function guard(root: string, url: string, tool_name: string, tool_input: Record<string, unknown>): Promise<{ code: number | null; said: string }> {
  const env = { ...process.env, PATH: `${TOOLS_DIR}:${dirname(process.execPath)}:/usr/bin:/bin`, HOME: TOOLS_DIR, BRAIN_HOME: root, BRAIN_GUARD_URL: url, BRAIN_TOKEN_FILE: join(TOOLS_DIR, "token"), CLAUDE_PROJECT_DIR: root };
  const child = spawn("sh", [HOOK], { env });
  let said = "";
  child.stderr.on("data", (chunk) => (said += chunk));
  child.stdin.end(JSON.stringify({ tool_name, tool_input, cwd: root }));
  return new Promise((done) => child.on("close", (code) => done({ code, said })));
}

function lockedBrain(): string {
  const root = apiBrain();
  writeFileSync(join(root, "topics/private-thing.md"), "---\ntype: Topic\ntitle: Private thing\n---\n\nThe zebrafish plan.\n");
  writeFileSync(join(root, ".log.jsonl"), '{"at":"2026-11-05T09:00:00","msg":"added topics/private-thing.md"}\n');
  return root;
}

type Call = [tool: string, input: Record<string, unknown>];
const PASSES: Call[] = [
  ["Read", { file_path: "projects/garden-shed.md" }],
  ["Grep", { pattern: "cedar" }],
  ["Grep", { pattern: "zebrafish", path: "projects" }],
  ["Glob", { pattern: "projects/*.md" }],
  ["Bash", { command: "brain index" }],
  ["mcp__brain__find", {}],
];
const BLOCKED: Call[] = [
  ["Read", { file_path: "topics/private-thing.md" }],
  ["Read", { file_path: "Topics/Private-Thing.md" }],
  ["Read", { file_path: ".log.jsonl" }],
  ["Edit", { file_path: "topics/private-thing.md" }],
  ["Grep", { pattern: "zebra\\w+" }],
  ["Grep", { pattern: "ZEBRAFISH", "-i": true }],
  ["Grep", { pattern: "private-thing" }],
  ["Glob", { pattern: "**/*.md" }],
  ["Bash", { command: "cat topics/private-thing.md" }],
  ["Bash", { command: "brain index; cat topics/*" }],
];

test("with a locked note, the hook passes open reads and stops each way to the locked one", async (t) => {
  const root = lockedBrain();
  const { base } = await apiFor(t, root);
  privacy(true, ["zebrafish"]);
  t.after(() => privacy(true, []));
  const codes = async (calls: Call[]) => Promise.all(calls.map(async ([tool, input]) => `${tool} ${JSON.stringify(input)} ${(await guard(root, base, tool, input)).code}`));
  const expected = (calls: Call[], code: number) => calls.map(([tool, input]) => `${tool} ${JSON.stringify(input)} ${code}`);
  assert.deepEqual(await codes(PASSES), expected(PASSES, 0));
  assert.deepEqual(await codes(BLOCKED), expected(BLOCKED, 2));
  assert.doesNotMatch((await guard(root, base, "Grep", { pattern: "plan" })).said, /zebrafish|private-thing/);
});

test("the hook refuses with AI off, and with brain serve stopped", async (t) => {
  const root = apiBrain();
  const { base, close } = await apiFor(t, root);
  const calls: Call[] = [["Read", { file_path: "projects/garden-shed.md" }], ["Grep", { pattern: "cedar" }], ["Bash", { command: "ls" }]];
  privacy(false, []);
  t.after(() => privacy(true, []));
  for (const [tool, input] of calls) {
    const off = await guard(root, base, tool, input);
    assert.equal(off.code, 2);
    assert.match(off.said, /AI is off/);
  }
  privacy(true, []);
  assert.equal((await guard(root, base, "Bash", { command: "ls" })).code, 0);
  close();
  const stopped = await guard(root, "http://127.0.0.1:1", "Read", { file_path: "projects/garden-shed.md" });
  assert.equal(stopped.code, 2);
  assert.match(stopped.said, /brain serve did not answer/);
});
