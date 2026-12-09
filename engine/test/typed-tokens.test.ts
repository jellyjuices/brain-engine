import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { sortCapture, type When } from "../src/capture/file.ts";
import { capture } from "../src/capture/actions.ts";
import { saveItem } from "../src/capture/pull.ts";
import { makeBrain } from "./fixture.ts";

process.env.BRAIN_TODAY = "2026-11-05";

function brain(): string {
  const root = makeBrain();
  writeFileSync(
    join(root, "people/omar.md"),
    "---\ntype: Person\ntitle: Omar\ndescription: A friend.\n---\n\n# To-dos\n\n# Notes\n",
  );
  writeFileSync(
    join(root, "topics/house.md"),
    "---\ntype: Topic\ntitle: House\ndescription: The house.\n---\n\n# To-dos\n\n# Notes\n",
  );
  return root;
}
const house = (root: string) => readFileSync(join(root, "topics/house.md"), "utf8");

function sorted(text: string, when: When = { kind: "date" }): string {
  const root = brain();
  const cap = capture(root, { text });
  sortCapture(root, loadAll(root), cap.path, "topics/house.md", when);
  return house(root);
}

test("a weekday word in a sorted to-do becomes a due token and the text stays", () => {
  assert.match(
    sorted("Call the roofer friday"),
    /- \[ \] Call the roofer friday · due 2026-11-06\n/,
  );
});

test("today and tomorrow words become due tokens", () => {
  assert.match(
    sorted("Pay the plumber tomorrow"),
    /- \[ \] Pay the plumber tomorrow · due 2026-11-06\n/,
  );
  assert.match(
    sorted("Water the plants today"),
    /- \[ \] Water the plants today · due 2026-11-05\n/,
  );
});

test("an ISO date in the words becomes a due token", () => {
  assert.match(
    sorted("Renew the permit 2026-12-01"),
    /- \[ \] Renew the permit 2026-12-01 · due 2026-12-01\n/,
  );
});

test("a date that is only part of a word is not a date", () => {
  for (const text of [
    "Fix the monitor",
    "Watch the sunday-best video",
    "Call Fridays Inc",
    "Ask about 2026-12-0123",
  ]) {
    assert.doesNotMatch(sorted(text), /· due/, text);
  }
});

test("@Name of a known person becomes a with token and the text stays", () => {
  assert.match(
    sorted("Ask @Omar about the keys"),
    /- \[ \] Ask @Omar about the keys · with \[Omar\]\(\.\.\/people\/omar\.md\)\n/,
  );
});

test("@Name with no known person stays plain text", () => {
  assert.doesNotMatch(sorted("Ask @Zed about the keys"), /· with/);
});

test("a person named plainly and typed with @ is linked once", () => {
  assert.equal(sorted("Ask Omar and @Omar").match(/· with /g)?.length, 1);
});

test("a picked day keeps its own due over a day word", () => {
  assert.match(
    sorted("Call the roofer friday", { kind: "date", due: "2026-11-20" }),
    /Call the roofer friday · due 2026-11-20\n/,
  );
});

test("someday and waiting stay without a due", () => {
  assert.doesNotMatch(sorted("Call the roofer friday", { kind: "someday" }), /· due/);
  assert.doesNotMatch(sorted("Call the roofer friday", { kind: "waiting" }), /· due/);
});

test("the add path files a typed day and name with real tokens", () => {
  const root = brain();
  const item = {
    client_id: "t1",
    text: "Call the roofer friday with @Omar",
    kind: "todo" as const,
    into: "topics/house.md",
  };
  assert.equal(saveItem(root, item).saved, "filed");
  assert.match(
    house(root),
    /- \[ \] Call the roofer friday with @Omar · with \[Omar\]\(\.\.\/people\/omar\.md\) · due 2026-11-06\n/,
  );
});

test("a day prefix still sets the due and drops the prefix", () => {
  const root = brain();
  saveItem(root, {
    client_id: "t2",
    text: "tomorrow: call the roofer",
    kind: "todo",
    into: "topics/house.md",
  });
  assert.match(house(root), /- \[ \] call the roofer · due 2026-11-06\n/);
});
