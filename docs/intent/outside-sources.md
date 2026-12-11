# Intent: Outside sources

**Intent:** a link the owner puts in a to-do or note is a reference. The home helper reads what is behind it, and the owner gets its to-dos and notes to check, like a journal entry. A choice then has every input in one place, and the owner never hunts through five apps.

## Problem

- A choice rests on a Figma page, a Slack thread, a Meet call and more. Each lives in its own tool.
- The owner keeps the pieces in their head, or loses them. That costs energy they do not have.
- Reading each link and typing out what it means is work the owner does not have energy for.
- Copying a whole thread or design into the brain makes a second home that drifts, and a pile no one reads.

## Aims

1. A link in any line shows as a link the owner can tap. The tap opens the exact page, thread or call in its own tool. A link alone never makes an Inbox row.
2. When the owner writes a to-do or note with a link in it, the line keeps the link as its reference. With the helper on, the helper reads the link in two passes:
   1. **Pull.** The helper uses the outside tool's MCP to read the page, thread or call. It keeps a short summary and the link as a stack on the line, like a resource.
   2. **Sort.** A second ask splits the stack into to-dos and notes, each with its subject, the same way a journal entry is split.
3. The stack shows as one Inbox row. A tap opens the check screen. The owner keeps or removes each bit. Only the kept bits are added, and each one links back to the source.
4. The owner can also ask their own agent: "add this link" or "from Slack" or "from my calendar". The `outside` skill sends the link through the same pull and sort. A call can give many bits; the owner checks them all on one screen.
5. A line with an outside link shows "From Figma" (or the tool's name). A subject page lists its outside links together.
6. The same link read twice makes one stack.

## User

The owner, on any of their devices, after they met, read or made something in another tool. Or in a chat with their own agent.

## Constraints

- Local and free. The pull and the sort run on the home helper with the local model. No paid AI.
- The home server holds the outside tools' tokens in `outside.env` in the brain's hidden `.config/` folder. Git in the brain ignores that folder, and nothing in the repo holds a token. (Owner moved the keys into the brain, 2026-12-11.) `setup.sh` asks for each tool the owner wants and skips the rest. Each tool signs in with OAuth 2 where the tool has it, not a pasted key. (Owner, 2026-12-11.)
- One read per link, not a sync. The helper reads when the line is added, and again only when the owner taps "Refresh" on the link. This fits "no live links to outside apps".
- The helper only reads. It never writes, posts or reacts in an outside tool.
- Nothing is added without the owner's yes on the check screen. With the helper off, the link stays a plain link and nothing waits.
- A stack is saved as a note in `resources/`, with the `reference` tag and the tag of the tool.
- Keep it small: a stack summary is 5 lines at most per source, plus the bits. Never keep a whole thread, transcript or design.
- Never invent a link. Use the link the owner gave or the one the tool returned.
- A kept bit has the link as a Markdown link, `[Figma: Checkout flow](https://…)`, and the tag of the tool, such as `#figma`. The tag only labels.
- A tool with no token, or a link on an unknown host, stays a plain link. The line says so in a few muted words, such as "Needs a Figma key to read", not an error.
- Screens say "From Figma" and "Outside links". The words come from the list in [README](README.md).

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- OAuth 2 sign-in for each tool, then a check of each tool against the real service. Step X12. Today each tool reads a token from `outside.env`.

## Open questions

1. Which tools come first? Figma, Slack, Meet and Calendar now. Drive, a task tool and email are the likely next ones.
2. Does a plain web page (not a known tool) get pulled too? The pick: no, until the owner asks.
