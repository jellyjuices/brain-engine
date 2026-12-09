import { test } from "node:test";
import assert from "node:assert/strict";
import { outsideLinks, OUTSIDE_HOSTS } from "../shared/outside.ts";

const FOUND = [
  { name: "a Markdown link on figma.com", input: "[Figma file](https://figma.com/file/1)", tool: "figma", title: "Figma file", url: "https://figma.com/file/1" },
  { name: "a Markdown link on slack.com", input: "[Slack thread](https://slack.com/archives/C123)", tool: "slack", title: "Slack thread", url: "https://slack.com/archives/C123" },
  { name: "a Markdown link on meet.google.com", input: "[Meeting](https://meet.google.com/abc-defg-hij)", tool: "meet", title: "Meeting", url: "https://meet.google.com/abc-defg-hij" },
  { name: "a Markdown link on calendar.google.com", input: "[Event](https://calendar.google.com/calendar/event?eid=abc)", tool: "calendar", title: "Event", url: "https://calendar.google.com/calendar/event?eid=abc" },
  { name: "a bare https:// link on figma.com", input: "Check https://figma.com/file/1 now", tool: "figma", title: "figma.com", url: "https://figma.com/file/1" },
  { name: "a bare https:// link on slack.com", input: "See https://slack.com/archives/C123", tool: "slack", title: "slack.com", url: "https://slack.com/archives/C123" },
];

for (const c of FOUND) {
  test(`outside: finds ${c.name}`, () => {
    const links = outsideLinks(c.input);
    assert.deepEqual(links.map((l) => ({ tool: l.tool, title: l.title, url: l.url })), [{ tool: c.tool, title: c.title, url: c.url }]);
  });
}

test("outside: a subdomain of a known host counts", () => {
  const links = outsideLinks("[App](https://app.slack.com/archives/C123)");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "slack");
});

const NONE = [
  { name: "notfigma.com is not figma.com", input: "https://notfigma.com/file" },
  { name: "text with no link returns []", input: "No links here at all" },
  { name: "unknown host is left out", input: "https://github.com/repo" },
];

for (const c of NONE) {
  test(`outside: ${c.name}`, () => {
    assert.deepEqual(outsideLinks(c.input), []);
  });
}

const ONCE = [
  { name: "same URL twice is returned once", input: "https://figma.com/file/1 and https://figma.com/file/1" },
  { name: "a Markdown link is not also counted as a bare link", input: "[Figma](https://figma.com/file/1)" },
];

for (const c of ONCE) {
  test(`outside: ${c.name}`, () => {
    assert.equal(outsideLinks(c.input).length, 1);
  });
}

const TRAILING = [
  { name: "trailing punctuation", input: "See https://figma.com/file/1." },
  { name: "trailing comma", input: "See https://figma.com/file/1," },
  { name: "trailing )", input: "See https://figma.com/file/1)" },
];

for (const c of TRAILING) {
  test(`outside: ${c.name} is stripped from bare links`, () => {
    assert.deepEqual(outsideLinks(c.input).map((l) => l.url), ["https://figma.com/file/1"]);
  });
}

test("outside: multiple different links are all found", () => {
  const text = "[Figma](https://figma.com/file/1) and https://slack.com/archives/C123";
  const links = outsideLinks(text);
  assert.equal(links.length, 2);
  assert.equal(links[0].tool, "figma");
  assert.equal(links[1].tool, "slack");
});

test("outside: OUTSIDE_HOSTS exports the known hosts", () => {
  assert.equal(OUTSIDE_HOSTS["figma.com"], "figma");
  assert.equal(OUTSIDE_HOSTS["slack.com"], "slack");
  assert.equal(OUTSIDE_HOSTS["meet.google.com"], "meet");
  assert.equal(OUTSIDE_HOSTS["calendar.google.com"], "calendar");
});
