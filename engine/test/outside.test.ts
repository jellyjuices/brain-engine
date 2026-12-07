import { test } from "node:test";
import assert from "node:assert/strict";
import { outsideLinks, OUTSIDE_HOSTS } from "../shared/outside.ts";

test("outside: finds a Markdown link on figma.com", () => {
  const links = outsideLinks("[Figma file](https://figma.com/file/1)");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "figma");
  assert.equal(links[0].title, "Figma file");
  assert.equal(links[0].url, "https://figma.com/file/1");
});

test("outside: finds a Markdown link on slack.com", () => {
  const links = outsideLinks("[Slack thread](https://slack.com/archives/C123)");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "slack");
  assert.equal(links[0].title, "Slack thread");
  assert.equal(links[0].url, "https://slack.com/archives/C123");
});

test("outside: finds a Markdown link on meet.google.com", () => {
  const links = outsideLinks("[Meeting](https://meet.google.com/abc-defg-hij)");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "meet");
  assert.equal(links[0].title, "Meeting");
  assert.equal(links[0].url, "https://meet.google.com/abc-defg-hij");
});

test("outside: finds a Markdown link on calendar.google.com", () => {
  const links = outsideLinks("[Event](https://calendar.google.com/calendar/event?eid=abc)");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "calendar");
  assert.equal(links[0].title, "Event");
  assert.equal(links[0].url, "https://calendar.google.com/calendar/event?eid=abc");
});

test("outside: finds a bare https:// link on figma.com", () => {
  const links = outsideLinks("Check https://figma.com/file/1 now");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "figma");
  assert.equal(links[0].title, "figma.com");
  assert.equal(links[0].url, "https://figma.com/file/1");
});

test("outside: finds a bare https:// link on slack.com", () => {
  const links = outsideLinks("See https://slack.com/archives/C123");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "slack");
  assert.equal(links[0].title, "slack.com");
  assert.equal(links[0].url, "https://slack.com/archives/C123");
});

test("outside: a subdomain of a known host counts", () => {
  const links = outsideLinks("[App](https://app.slack.com/archives/C123)");
  assert.equal(links.length, 1);
  assert.equal(links[0].tool, "slack");
});

test("outside: notfigma.com is not figma.com", () => {
  const links = outsideLinks("https://notfigma.com/file");
  assert.equal(links.length, 0);
});

test("outside: text with no link returns []", () => {
  const links = outsideLinks("No links here at all");
  assert.equal(links.length, 0);
});

test("outside: same URL twice is returned once", () => {
  const text = "https://figma.com/file/1 and https://figma.com/file/1";
  const links = outsideLinks(text);
  assert.equal(links.length, 1);
});

test("outside: a Markdown link is not also counted as a bare link", () => {
  const text = "[Figma](https://figma.com/file/1)";
  const links = outsideLinks(text);
  assert.equal(links.length, 1);
});

test("outside: trailing punctuation is stripped from bare links", () => {
  const links = outsideLinks("See https://figma.com/file/1.");
  assert.equal(links.length, 1);
  assert.equal(links[0].url, "https://figma.com/file/1");
});

test("outside: trailing comma is stripped from bare links", () => {
  const links = outsideLinks("See https://figma.com/file/1,");
  assert.equal(links.length, 1);
  assert.equal(links[0].url, "https://figma.com/file/1");
});

test("outside: trailing ) is stripped from bare links", () => {
  const links = outsideLinks("See https://figma.com/file/1)");
  assert.equal(links.length, 1);
  assert.equal(links[0].url, "https://figma.com/file/1");
});

test("outside: multiple different links are all found", () => {
  const text = "[Figma](https://figma.com/file/1) and https://slack.com/archives/C123";
  const links = outsideLinks(text);
  assert.equal(links.length, 2);
  assert.equal(links[0].tool, "figma");
  assert.equal(links[1].tool, "slack");
});

test("outside: unknown host is left out", () => {
  const links = outsideLinks("https://github.com/repo");
  assert.equal(links.length, 0);
});

test("outside: OUTSIDE_HOSTS exports the known hosts", () => {
  assert.equal(OUTSIDE_HOSTS["figma.com"], "figma");
  assert.equal(OUTSIDE_HOSTS["slack.com"], "slack");
  assert.equal(OUTSIDE_HOSTS["meet.google.com"], "meet");
  assert.equal(OUTSIDE_HOSTS["calendar.google.com"], "calendar");
});
