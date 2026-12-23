import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWhen, splitPrefix, whenFrom } from "../shared/todos/index.ts";

const NOW = "2026-11-05";

test("a date that is not on the calendar is not a day", () => {
  assert.throws(() => parseWhen("2026-02-31", NOW), /There is no 2026-02-31\./);
  assert.equal(whenFrom("2026-13-01", NOW), undefined);
  assert.deepEqual(splitPrefix("2026-02-31: nope", NOW), { text: "2026-02-31: nope" });
});

test("a word that starts like a weekday is that weekday", () => {
  assert.deepEqual(splitPrefix("satisfaction: send the form", NOW), {
    when: { kind: "date", due: "2026-11-07" },
    text: "send the form",
  });
});
