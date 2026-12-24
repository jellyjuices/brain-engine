process.env.TZ = "America/Toronto";

import { mock, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readNote } from "../src/core/files.ts";
import { capture } from "../src/capture/actions.ts";
import { addJournalNote } from "../src/capture/journal.ts";
import { saveItem } from "../src/capture/pull.ts";
import { apiFor } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const EVENING = "2026-11-06T01:30:00.000Z";
const EVENING_HERE = "2026-11-05T20:30";

function clockAt(t: TestContext, iso: string) {
  mock.timers.enable({ apis: ["Date"], now: Date.parse(iso) });
  t.after(() => mock.timers.reset());
}

const times = [
  { sent: "a UTC time", created_at: EVENING, created: EVENING_HERE },
  { sent: "a time with an offset", created_at: "2026-11-06T02:30:00+01:00", created: EVENING_HERE },
  { sent: "a local time", created_at: "2026-11-05T20:30:00", created: EVENING_HERE },
  { sent: "a day alone", created_at: "2026-11-05", created: "2026-11-05" },
  { sent: "a time that does not exist", created_at: "2026-11-05T20:75Z", created: "2026-11-05T20:75" },
];

for (const { sent, created_at, created } of times)
  test(`an evening add with ${sent} keeps the local day`, async (t) => {
    const a = await apiFor(t);
    const { data } = await a.call("POST", "/api/inbox", { client_id: "e1", text: "Buy a birthday card", created_at });
    assert.equal(readNote(a.root, data.path).meta.created, created);
  });

const zones = [
  { side: "west", zone: "America/Toronto", sent: EVENING, here: EVENING_HERE, stamp: "2026-11-05-2030" },
  { side: "east", zone: "Asia/Tokyo", sent: "2026-11-05T16:30:00.000Z", here: "2026-11-06T01:30", stamp: "2026-11-06-0130" },
];

function inZone(t: TestContext, zone: string) {
  const before = process.env.TZ;
  process.env.TZ = zone;
  t.after(() => { process.env.TZ = before; });
}

for (const { side, zone, sent, here, stamp } of zones) {
  test(`${side} of UTC, an add takes the local time in its path, its created and its generated`, (t) => {
    inZone(t, zone);
    const { path, meta } = capture(makeBrain(), { text: "Buy a birthday card", createdAt: sent, by: "claude" });
    assert.deepEqual([path, meta.created, meta.generated], [`inbox/${stamp}-buy-a-birthday-card.md`, here, { by: "claude", at: here }]);
  });

  test(`${side} of UTC, a journal entry takes the local time in its path, its date and its generated`, (t) => {
    inZone(t, zone);
    const root = makeBrain();
    const { path } = addJournalNote(root, [], { text: "Quiet night.", at: sent, by: "claude" });
    const { date, generated } = readNote(root, path).meta;
    assert.deepEqual([path, date, generated], [`journal/${stamp}-quiet-night.md`, here, { by: "claude", at: `${here}:00` }]);
  });
}

test("an evening add with no time gets the local day and time", async (t) => {
  clockAt(t, EVENING);
  const a = await apiFor(t);
  const { data } = await a.call("POST", "/api/inbox", { client_id: "e2", text: "Buy a birthday card" });
  assert.deepEqual([data.path, readNote(a.root, data.path).meta.created], ["inbox/2026-11-05-2030-buy-a-birthday-card.md", EVENING_HERE]);
});

test("an evening fact sent with a UTC time is filed under the local day", async (t) => {
  const a = await apiFor(t);
  await a.call("POST", "/api/inbox", { client_id: "e3", kind: "fact", into: "people/alex-sample.md", text: "Likes oat milk", created_at: EVENING });
  assert.match(readFileSync(join(a.root, "people/alex-sample.md"), "utf8"), /^- 2026-11-05 · Likes oat milk$/m);
});

test("an evening journal entry sent with a UTC time is saved on the local day", async (t) => {
  const a = await apiFor(t);
  const { data } = await a.call("POST", "/api/add", { client_id: "e4", kind: "journal", text: "Quiet night at the shed.", created_at: EVENING });
  assert.deepEqual([data.path.slice(0, 23), readNote(a.root, data.path).meta.date], ["journal/2026-11-05-2030", EVENING_HERE]);
});

test("a journal entry with its own day takes the local time from a UTC time", async (t) => {
  const a = await apiFor(t);
  const { data } = await a.call("POST", "/api/journal", { date: "2026-11-05", text: "Quiet night at the shed.", created_at: EVENING });
  assert.equal(readNote(a.root, data.path).meta.date, EVENING_HERE);
});

test("an evening add that waited in the relay keeps the local day", () => {
  const root = makeBrain();
  const { path } = saveItem(root, { client_id: "e5", text: "Buy a birthday card", created_at: EVENING }, undefined, true);
  assert.equal(readNote(root, path!).meta.created, EVENING_HERE);
});

test("Inbox lists an evening add before the journal entry that came after it", async (t) => {
  const a = await apiFor(t);
  await a.call("POST", "/api/journal", { date: "2026-11-05", text: "Quiet night at the shed.", created_at: "2026-11-05T21:05:00" });
  await a.call("POST", "/api/inbox", { client_id: "e6", text: "Buy a birthday card", created_at: EVENING });
  const { data } = await a.call("GET", "/api/unsorted");
  assert.deepEqual(data.items.map((i: { created: string }) => i.created), [EVENING_HERE, "2026-11-05T21:05"]);
});
