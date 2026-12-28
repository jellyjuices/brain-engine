import { test } from "node:test";
import assert from "node:assert/strict";
import { inlineParts } from "../shared/line/index.ts";

test("a leading date is the due date", () => {
  assert.deepEqual(inlineParts("2026-11-23 Book a follow up with Robin @Acme"), { due: "2026-11-23", names: ["Acme"], text: "Book a follow up with Robin" });
});

test("a trailing date is the due date", () => {
  assert.deepEqual(inlineParts("Book a follow up 2026-11-23"), { due: "2026-11-23", names: [], text: "Book a follow up" });
});

const TEXTS = [
  { name: "a name that starts another name leaves no letters behind", text: "Ask @Rob and @Robin about it", left: "Ask and about it" },
  { name: "punctuation after a name stays", text: "Ask @Robin, then call", left: "Ask , then call" },
  { name: "a second date stays", text: "2026-11-23 Move it from 2026-11-20", left: "Move it from 2026-11-20" },
  { name: "a date in the middle stays", text: "Pay on 2026-11-23 the rent", left: "Pay on 2026-11-23 the rent" },
  { name: "bold marks and links stay", text: "**Call** [Sam](../people/sam.md) @Robin", left: "**Call** [Sam](../people/sam.md)" },
  { name: "a name with signs in it is only removed as typed", text: "Ask @Ann's cat and Ann", left: "Ask cat and Ann" },
];

for (const c of TEXTS) {
  test(`the text without date and names: ${c.name}`, () => {
    assert.equal(inlineParts(c.text).text, c.left);
  });
}

const NAMES = [
  { name: "two names and a name with a capital inside", text: "Call @Robin and @NorthWind about it", names: ["Robin", "NorthWind"] },
  { name: "a repeated name shows once", text: "@Robin then @Robin", names: ["Robin"] },
  { name: "a name punctuated at the end still counts", text: "Ask @Robin, then @Omar.", names: ["Robin", "Omar"] },
];

for (const c of NAMES) {
  test(c.name, () => {
    assert.deepEqual(inlineParts(c.text).names, c.names);
  });
}

test("an email is not a name", () => {
  assert.deepEqual(inlineParts("Write to robin@example.com"), { names: [], text: "Write to robin@example.com" });
});

test("a date in the middle or an impossible date is not a due date", () => {
  assert.equal(inlineParts("Pay on 2026-11-23 the rent").due, undefined);
  assert.equal(inlineParts("2026-13-45 Book it").due, undefined);
});
