import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fillJob, isSameJob, valuesIn } from "../src/core/job-template.ts";
import { REPO } from "./fixture.ts";
import { JOB_VALUES } from "./update-world.ts";

const FOLDER = join(REPO, "..", "ops", "launchd");
const TEMPLATES = readdirSync(FOLDER).filter((name) => name.endsWith(".plist"));

for (const name of TEMPLATES)
  test(`the values in a filled ${name} fill the template to the same text`, () => {
    const template = readFileSync(join(FOLDER, name), "utf8");
    const filled = fillJob(template, JOB_VALUES);
    const values = valuesIn(template, filled)!;
    assert.deepEqual(Object.entries(values).filter(([word, value]) => JOB_VALUES[word] !== value), []);
    assert.equal(fillJob(template, values), filled);
  });

test("a word with no value is an error, and a word in a comment is not", () => {
  assert.throws(() => fillJob("<string>__NODE__ __PORT__ __PORT__</string>", { NODE: "/n" }), /^Error: No value for PORT$/);
  assert.equal(fillJob("<!-- __WORDS__ --><string>__NODE__</string>", { NODE: "/n" }), "<!-- __WORDS__ --><string>/n</string>");
});

test("a file that does not match its template gives no values", () => {
  assert.equal(valuesIn("<string>__NODE__</string><true/>", "<string>/n</string><false/>"), undefined);
  assert.equal(valuesIn("<a>__NODE__</a><b>__NODE__</b>", "<a>/one</a><b>/two</b>"), undefined);
});

test("a new comment is not a new job", () => {
  assert.equal(isSameJob("<!-- old -->\n<true/>", "<!-- new\nlines -->\n<true/>"), true);
  assert.equal(isSameJob("<!-- old --><true/>", "<!-- old --><false/>"), false);
});
