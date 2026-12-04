# Intent: Outside sources

**Intent:** what the owner learns in other tools reaches the brain with a link back, so a choice has every input in one place and they never hunt through five apps.

## Problem

- A choice rests on a Figma page, a Slack thread, a Meet call and more. Each lives in its own tool.
- The owner keeps the pieces in their head, or loses them. That costs energy they do not have.
- Copying a whole thread or design into the brain makes a second home that drifts, and a pile no one reads.

## Outcomes

1. The owner gives their agent a link, or picks from a tool, and says add. A to-do or a note lands in Inbox with the link kept.
2. The line says which tool it came from. It names the page or thread in words the owner knows.
3. A tap on the link opens the exact page, thread or call in its own tool.
4. Later, the app shows "From Figma" on such a line, and a subject or decision page lists its outside links together.
5. Adding the same link twice makes one item.

## User

The owner, in a chat they start with their own agent, after they met, read or made something in another tool.

## Constraints

- The first version is a skill in the brain folder. It uses the outside tool's own MCP server, which the owner connects in their own agent. The brain gains no code for it.
- The skill adds through the brain's MCP `add` tool and nothing else. It never edits notes as files.
- Local and free. No paid AI in the engine. The skill runs inside the owner's own agent, in a chat they start.
- The brain keeps the to-do or note. The outside tool gets a link, never a copy ([README](README.md) System table).
- One snapshot, not a sync. The skill reads once and keeps a short summary and the link. The brain never calls an outside tool on its own. This fits "no live links to outside apps".
- The brain and the repo never hold an outside token, key or id. They stay in the owner's agent.
- Keep the owner's yes: the skill shows the line it will add and waits for a yes.
- Keep it small: a summary is 5 lines at most. Never paste a whole thread, transcript or design.
- Never invent a link. Use the link the owner gave or the one the tool returned.
- A line has the link as a Markdown link, `[Figma: Checkout flow](https://…)`, and the tag of the tool, such as `#figma`. The tag only labels. It never decides where the line is filed.
- Nothing files itself. The add has no subject, so it waits in Inbox with a guess, like any add.
- Screens say "From Figma" and "Outside links". The words come from the list in [README](README.md).

## Open questions

1. Does the app ever read an outside tool itself? That needs the home server to hold the owner's tokens. It breaks "nothing outside is live", so the answer is no until the owner says otherwise.
2. Which tools matter after Figma, Slack and Meet? Calendar, Drive, a task tool and email are the likely next ones.
