import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { calendarEntries, calendarFeed, foldLine, icsText } from "../src/todos/calendar.ts";
import { createServer } from "../src/interface/server.ts";
import { writePluginSaved } from "../src/plugins/plugins.ts";
import { makeBrain, TEST_CONFIG } from "./fixture.ts";

function brain(): string {
  const root = makeBrain();
  writeFileSync(join(root, "projects/visit.md"), `---\ntype: Project\ntitle: Doctor visit\ndescription: A visit.\n---\n\n# To-dos\n\n- [ ] Ask about pills, sleep · due 2026-11-20\n- [ ] No date here\n- [x] Old one · due 2026-11-01\n`);
  writeFileSync(join(root, "events/checkup.md"), `---\ntype: Event\ntitle: Checkup\ndescription: A checkup.\ndate: 2026-11-18\nstatus: upcoming\n---\n\n# Prep\n`);
  return root;
}

test("entries hold open to-dos with a date and open events, by date", () => {
  const entries = calendarEntries(brain());
  assert.deepEqual(entries.map((e) => [e.date, e.title]), [["2026-11-18", "Checkup"], ["2026-11-20", "Ask about pills, sleep"]]);
  assert.equal(entries[1]!.about, "Doctor visit");
});

test("the feed is all-day iCalendar with stable ids", () => {
  const root = brain();
  const feed = calendarFeed(root, "20261114T000000Z");
  assert.match(feed, /^BEGIN:VCALENDAR\r\n/);
  assert.match(feed, /DTSTART;VALUE=DATE:20261120\r\nDTEND;VALUE=DATE:20261121\r\n/);
  assert.match(feed, /SUMMARY:Ask about pills\\, sleep\r\n/);
  assert.match(feed, /DESCRIPTION:About what: Doctor visit\r\n/);
  assert.equal(feed.match(/BEGIN:VEVENT/g)!.length, 2);
  assert.equal(calendarFeed(root, "20261114T000000Z"), feed);
});

test("text is escaped and long lines fold without breaking characters", () => {
  assert.equal(icsText("a;b,c\\d\ne"), "a\\;b\\,c\\\\d\\ne");
  const folded = foldLine("SUMMARY:" + "é".repeat(60));
  assert.deepEqual(folded.split("\r\n").map((part) => Buffer.byteLength(part)).filter((bytes) => bytes > 75), []);
  assert.equal(folded.replaceAll("\r\n ", ""), "SUMMARY:" + "é".repeat(60));
});

async function serveFeed(t: TestContext): Promise<string> {
  const server = createServer(brain(), "test-token");
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/cal.ics`;
}

test("brain serve refuses the feed with no token", async (t) => {
  assert.equal((await fetch(await serveFeed(t))).status, 401);
});

const signedIn = { headers: { Authorization: "Bearer test-token" } };

test("the feed answers 404 when the calendar is off, and 200 after the switch", async (t) => {
  t.after(() => writePluginSaved({}));
  const url = await serveFeed(t);
  assert.equal((await fetch(url, signedIn)).status, 404);
  writePluginSaved({ calendar: { on: true, setup: {} } });
  assert.equal((await fetch(url, signedIn)).status, 200);
  writePluginSaved({ calendar: { on: false, setup: {} } });
  assert.equal((await fetch(url, signedIn)).status, 404);
});

test("an owner with CAL_TOKEN and no APP_HOST keeps the feed", async (t) => {
  const file = join(TEST_CONFIG, "web.env");
  t.after(() => writeFileSync(file, ""));
  writeFileSync(file, `CAL_TOKEN=${"c".repeat(40)}\n`);
  assert.equal((await fetch(await serveFeed(t), signedIn)).status, 200);
});

test("brain serve sends the feed at /api/cal.ics with the token", async (t) => {
  t.after(() => writePluginSaved({}));
  writePluginSaved({ calendar: { on: true, setup: {} } });
  const res = await fetch(await serveFeed(t), { headers: { Authorization: "Bearer test-token" } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type")!, /^text\/calendar/);
  assert.match(await res.text(), /SUMMARY:Checkup/);
});

test("a to-do with a Markdown link shows only the name in the feed", () => {
  const root = brain();
  writeFileSync(join(root, "areas/general.md"), `---\ntype: Area\ntitle: General\ndescription: To-dos with no subject.\n---\n\n# To-dos\n\n- [ ] Call [Sam Lee](../people/sam-lee.md) about the **shed** · due 2026-11-21\n`);
  const titles = calendarEntries(root).map((e) => e.title);
  assert.deepEqual(titles.filter((t) => t.startsWith("Call")), ["Call Sam Lee about the shed"]);
});
