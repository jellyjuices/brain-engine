# Track X: Outside sources

**Intent:** a link in a to-do or note is a reference. The home helper pulls what is behind it into a stack, then sorts the stack into to-dos and notes for the owner to check, like a journal entry. See [outside-sources.md](../intent/outside-sources.md). Needs Track I (resources), because a stack reuses its Inbox row and check screen.

**Done when:**

- A bare `https://` link in any line shows as a link the owner can tap, the same as a Markdown link. A link alone makes no Inbox row.
- `outsideLinks(text)` in `engine/shared/outside.ts` finds each link on a known host (figma.com, slack.com, meet.google.com, calendar.google.com) and names its tool. The host table is the one place a tool is named.
- An add with a known link, and the helper on, queues one `pull` ask for that line. The same link never queues twice.
- The `pull` ask calls the tool's MCP server from the home helper, keeps at most 5 lines of summary and the link, and saves it as a stack. A tool with no token marks the line "Not read" and queues nothing.
- A done `pull` queues a `split` ask on the stack. Inbox shows one row: reading, then "Ready to sort". The check screen is the one Track I uses.
- Each kept bit has `[Tool: Title](url)` and `#tool`, and links back to the line it came from.
- Tokens live in `~/.config/brain/outside.env`. `setup.sh` asks for each tool and skips the rest. Nothing outside is written to.
- The `outside` skill sends a link or a pick through the same `pull` and `split`, not its own add.
- A line with an outside link shows a "From <tool>" chip, and a subject page lists its outside links in one group.

**Limits:**

- Local model only. No paid AI.
- The helper only reads outside tools. One read per link, plus "Read again" on the owner's tap.
- Use only the words in the README list on any screen and in the skill.

**Now:** `InlineText` in `app/src/components/markdown/` already renders Markdown links. The helper queue (`engine/src/helper/queue.ts`, `jobForJournal`) and `runSplit` in `split.ts` run the journal split. The `outside` skill (`starter/.claude/skills/outside/`) adds one line through `add`, with `tools.md` per tool.

| #   | Step                                                                                                                                                                        | Size   | Needs                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------ |
| X4  | `engine/shared/outside.ts`: `outsideLinks(text)` returns `{ tool, title, url }` for each Markdown or bare link on a known host. Test in `engine/test/outside.test.ts`       | Small  | none                     |
| X7  | App: `InlineText` makes a bare `https://` link tappable. Test in the app                                                                                                    | Small  | none                     |
| X8  | `setup.sh` asks for a token per tool into `~/.config/brain/outside.env`, dry run first. `outsideConfig()` in `engine/src/helper/` reads it                                  | Small  | none                     |
| X9  | Helper `pull` ask: an MCP client per tool from `outside.env`, reads one link, writes the stack (summary and link) as a resource. Queued from an add that holds a known link | Medium | X4, X8, I2               |
| X10 | A done `pull` queues `split` on the stack, so the Inbox row and check screen of Track I show it                                                                             | Small  | X9, I track check screen |
| X11 | The `outside` skill sends a link or a pick ("from Slack", "from my calendar", at most 5 items) to `pull`, not to `add`                                                      | Small  | X9                       |
| X5  | `design-mock` skill: a "From Figma" chip, a "Not read" word, "Read again", and an "Outside links" group on a subject page. Mock stories only                                | Small  | X4, owner approves mock  |
| X6  | App: build the chip and the group from the approved mock, reading `@shared/outside`                                                                                         | Medium | X5                       |
