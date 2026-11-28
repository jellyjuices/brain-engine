import { test } from "node:test";
import assert from "node:assert/strict";
import { inlineParts } from "../shared/line/index.ts";

test("a leading date is the due date", () => {
  assert.deepEqual(inlineParts("2026-11-23 Book a follow up with Robin @Acme"), { due: "2026-11-23", names: ["Acme"] });
});

test("a trailing date is the due date", () => {
  assert.deepEqual(inlineParts("Book a follow up 2026-11-23"), { due: "2026-11-23", names: [] });
});

test("two names and a name with a capital inside", () => {
  assert.deepEqual(inlineParts("Call @Robin and @NorthWind about it").names, ["Robin", "NorthWind"]);
});

test("a repeated name shows once", () => {
  assert.deepEqual(inlineParts("@Robin then @Robin").names, ["Robin"]);
});

test("an email is not a name", () => {
  assert.deepEqual(inlineParts("Write to robin@example.com"), { names: [] });
});

test("a date in the middle or an impossible date is not a due date", () => {
  assert.equal(inlineParts("Pay on 2026-11-23 the rent").due, undefined);
  assert.equal(inlineParts("2026-13-45 Book it").due, undefined);
});

test("a name punctuated at the end still counts", () => {
  assert.deepEqual(inlineParts("Ask @Robin, then @Omar.").names, ["Robin", "Omar"]);
});
