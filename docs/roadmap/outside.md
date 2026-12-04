# Track X: Outside sources

**Intent:** a link or a pick from another tool (Figma, Slack, Meet) becomes a to-do or note in Inbox that links back. See [outside-sources.md](../intent/outside-sources.md). The MVP is a skill. The app part comes after.

**Done when:**

- `starter/.claude/skills/outside/SKILL.md` exists, and `ops/setup.sh` copies it into a brain with no change to the script.
- Given a figma.com, Slack or Meet link, the skill adds one to-do or one journal entry through the `add` tool, never by editing a file.
- The added text holds the link as `[Tool: Title](url)` and the tag `#tool`, such as `#figma`.
- The add has no `into`, so it waits in Inbox with a guess, and one `undo` takes it back.
- The skill shows the line and waits for the owner's yes before it calls `add`.
- The skill never keeps more than 5 lines of summary, and keeps no token, key or outside id.
- Adding the same link twice makes one item (`client_id` comes from the link).
- `engine/test/outside-add.test.ts` shows a Markdown link with square brackets in its title and parentheses in its url survives an agent `add`, and `brain check` passes.
- No engine route, tool or dependency was added for the MVP.
- A line with a known outside link shows a "From <tool>" chip in the app, and a tap opens the link.
- A subject page lists its outside links in one group.

**Limits:**

- No paid AI in the engine. The skill runs in the owner's own agent.
- The brain never calls an outside tool and never holds its token.
- Use only the words in the README list on any screen and in the skill.
- The skill is one `SKILL.md` under 60 lines, with the per-tool detail in `tools.md` beside it.

**Now:** the `add` tool takes `text`, `client_id`, `tags`, `by`, `kind` (`todo` or `journal`), `title` and optional `into`. With no `into` it waits in Inbox. Look at `starter/.claude/skills/sort/SKILL.md` for the skill format. Tags are `#word` in the text.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| X1 | Skill `outside`: input is a link. Read it with the tool's MCP, show one line (to-do or journal entry, with `[Tool: Title](url)` and `#tool`), wait for yes, call `add` with `client_id` from the link. Add the skill to the lists in `starter/AGENTS.md` and `starter/.claude/CLAUDE.md`. Add `engine/test/outside-add.test.ts` (use `test/fixture.ts`; run it like `mcp.test.ts`) | Medium | none |
| X2 | `starter/.claude/skills/outside/tools.md`: what to read and keep per tool. Figma: file and frame name from `get_metadata`, the link the owner gave, a to-do like "Review <frame>". Slack: thread's first line as title, 3 line summary, the permalink the tool returned (else ask the owner for it). Meet or Calendar: event title and time, `htmlLink`, 5 line summary from the transcript, each action item as its own to-do with the same link, added after one yes on the full list | Small | X1 |
| X3 | Skill pick mode: "from Slack" or "from my calendar" lists at most 5 recent items from the tool (saved messages, today's events), the owner picks by number, then X1 runs on each pick | Small | X2 |
| X4 | `engine/shared/outside.ts`: `outsideLinks(text)` returns `{ tool, title, url }` for each Markdown link on a known host (figma.com, slack.com, meet.google.com, calendar.google.com). The host table is the one place a tool is named. A source is marked by its tag, such as `#figma`, and X4 also reads the link's host. Test in `engine/test/outside.test.ts` | Small | X1 |
| X5 | `design-mock` skill: a "From Figma" chip on a to-do row and a note line, and an "Outside links" group on a subject page and a decision page. Mock stories only | Small | X4, owner approves mock |
| X6 | App: build the chip and the group from the approved mock, reading `@shared/outside`. The decision page part waits for U1 | Medium | X5, U1 for the decision page |
