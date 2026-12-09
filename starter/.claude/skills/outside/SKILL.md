---
name: outside
description: Sends a link from an outside tool, or a pick from Slack or the calendar, to the home helper to read. Use when the owner shares a link from Figma, Slack, Meet or Calendar, or says "from Slack" or "from my calendar".
---

# /outside

This skill sends links to the home helper. The helper reads each link and makes a resource to sort in Inbox. The skill never copies what is behind a link into the brain.

Read `.claude/rules/notes.md` first. Use only the words in `AGENTS.md`.

## 1. Find the items

- The owner gave a link: that link is the one item.
- The owner said "from Slack" or "from my calendar": use the tool's MCP to find what they mean. Take the link of each match. Read `tools.md` for the tool first.
- A pick holds at most 5 items. If more match, show the 5 best and say that 5 is the most. The owner can ask again for more.

Use the MCP only to find the link and its title. Never copy a message, a summary, a transcript or a design into the brain.

## 2. Show the list

Show each item as one line: `[Tool: Title](url)`. Use the tool's name and the item's title. Never invent a link. Use the link the owner gave or the one the tool returned.

Example: `[Slack: Launch plan](https://example.slack.com/archives/C01/p1700000000000000)`

Wait for the owner's yes on the list. The owner can remove items first. Do not call `add` until the owner says yes.

## 3. Add each link

For each item, call `add` once.

- `text`: the one line from step 2 and nothing else. Do not add a summary or a quote.
- `client_id`: the link URL. The brain keeps one line per `client_id`, so the same link twice adds nothing.
- Leave out `kind`. A line with `kind: "journal"` is not read.

The helper sees the link in the line and reads it. It makes a resource. The owner sorts the resource in Inbox.

## 4. No key for the tool

The helper reads a tool only when its key is set on the home server. With no key for that tool, the line stays and the helper marks it "Not read". Nothing is lost. Tell the owner which tool has no key. The owner can add the key with `ops/setup.sh`.

## 5. Say what happened

Tell the owner in one line how many links you added, and that the resources wait in Inbox. Name each link that has no key.
