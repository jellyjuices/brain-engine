import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { migrateTags } from "../migrations/2026-12-29-tags.ts";
import { loadAll, readNote } from "../src/core/files.ts";
import { undoLast } from "../src/core/log.ts";
import { isIntakeCapture } from "../src/intake/scoped.ts";
import { makeBrain } from "./fixture.ts";

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

function oldBrain(): { root: string; files: Record<string, string> } {
  const root = makeBrain();
  const files: Record<string, string> = {
    "topics/paint.md":
      "---\ntype: Topic\n# mine\ntitle: Paint\ntags:\n  - home\n  - money\n---\n\nThe wall is #a1b2c3.\n\n- [ ] Buy a brush\n",
    "inbox/dump.md": "---\ntype: Capture\ntags: [intake, work]\n---\n\nShip it\n",
    "resources/list.md":
      "---\r\ntype: Resource\r\ntags: [reference, a1b2c3]\r\n---\r\n\r\nA list\r\n",
  };
  files["areas/health.md"] = "---\ntype: Area\ntitle: Health\ntags: [health]\n---\n\n# To-dos\n";
  for (const [path, text] of Object.entries(files)) writeFileSync(join(root, path), text);
  return { root, files };
}

test("tags move from the front matter to #word lines, once, with one undo", () => {
  const { root, files } = oldBrain();
  const dry = migrateTags(root);
  assert.equal(dry.wrote, false);
  for (const [path, text] of Object.entries(files)) assert.equal(read(root, path), text);
  assert.equal(migrateTags(root, { write: true }).wrote, true);
  assert.equal(
    read(root, "topics/paint.md"),
    "---\ntype: Topic\n# mine\ntitle: Paint\n---\n\nThe wall is #a1b2c3.\n\n- [ ] Buy a brush\n\n#home #money\n",
  );
  assert.equal(
    read(root, "inbox/dump.md"),
    "---\ntype: Capture\ntags: [intake]\n---\n\nShip it\n\n#work\n",
  );
  assert.equal(isIntakeCapture(readNote(root, "inbox/dump.md")), true);
  assert.equal(read(root, "resources/list.md"), files["resources/list.md"]);
  assert.match(read(root, "areas/health.md"), /\n#health\n$/);
  assert.ok(loadAll(root).every((n) => !n.error));
  const again = migrateTags(root, { write: true });
  assert.deepEqual([again.changes, again.wrote], [[], false]);
  assert.deepEqual(
    again.kept.map((k) => k.path),
    ["resources/list.md"],
  );
  undoLast(root);
  for (const [path, text] of Object.entries(files)) assert.equal(read(root, path), text);
});
