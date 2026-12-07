---
name: outside
description: Turns a link from an outside tool into a to-do or journal entry that links back. Use when the owner shares a link from Figma, Slack or Meet.
---

# /outside

This skill takes a link from an outside tool and writes one line to the brain. Use the tool's MCP to read the link. Show one line only: a to-do or a journal entry. Wait for the owner's yes. Then call `add` with `client_id` set to the link.

Read `.claude/rules/notes.md` first. Use only the words in `AGENTS.md`.

## 1. Read the link

Read `tools.md` for the tool first. Then call the tool's MCP (Figma, Slack, Meet) to read the link. Show one line of what it says.

## 2. Propose one line

Write one line. Pick a to-do or a journal entry.

- A to-do: `- [ ] … · due …`
- A journal entry: one sentence about what the link says

Add a link back to the source: `[Tool: Title](url)`. Add a tag: `#tool`.

Example to-do: `- [ ] Read the design · due today [Figma: Home](https://figma.example/file/1) #figma`

Example journal: `- Today I saw [Slack: Team chat](https://slack.example/ch/1) #slack`

## 3. Wait for yes

Ask the owner to say yes. Do not call `add` until the owner says yes.

## 4. Call add

Call `add` with `kind: "todo"` for a to-do or `kind: "journal"` for a journal entry, and `client_id` set to the link URL. The brain deduplicates by `client_id`. A second call with the same `client_id` adds nothing.
