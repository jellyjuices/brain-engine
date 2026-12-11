# Intent: Reports

**Intent:** one page that says where things stand, made new each time the owner opens it.

## Problem

- The owner sometimes wants the whole picture, not one list.
- A summary that is saved goes stale.

## Aims

1. The Brain tab has a Reports part with two rows: Today ("What is due and what is next") and This week ("Inbox, quiet projects and Someday").
2. A tap opens the report as a page of text.
3. On a device that can summarize by itself, "Summarize on this device" adds a short summary above the report.
4. An agent can read the same reports from `brain serve`, and one more for each life area.

## User

The owner, when they want to look across everything. Never at a set time.

## Constraints

- A report is computed on read from the notes. It is a cache, never a source.
- The route is `GET /api/reports/<today|weekly|area/<slug>>`. It is not an MCP tool.
- A report comes from the home server. With no signal, the page says so.
- The summary runs on the device. No paid AI.
- No report asks the owner to do a review. Look-back is on demand ([README](README.md), "No set habit").
- `brain index` also writes `.reports/index.md`, a map of every note. Git ignores `.reports/`.

## Open questions

1. The weekly report is named "Weekly review" in the engine, and the README says "no weekly or set review". Keep it as an on-demand page, or rename it?
2. Roadmap step U5 lists `report` as an old screen to delete. The Brain tab still links to it. Which one is right?
3. This file was written from the code on 2026-12-11. The owner has not checked the Problem and the Aims.
