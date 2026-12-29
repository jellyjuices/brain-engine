# Track X: Outside sources

**Intent:** a link in a to-do or note is a reference. The home helper pulls what is behind it into a stack, then sorts the stack into to-dos and notes for the owner to check, like a journal entry. See [outside-sources.md](../intent/outside-sources.md). Needs Track I (resources), because a stack reuses its Inbox row and check screen.

**Done when:**

- A bare `https://` link in any line shows as a link the owner can tap, the same as a Markdown link. A link alone makes no Inbox row.
- `outsideLinks(text)` in `engine/shared/outside.ts` finds each link on a known host (figma.com, slack.com, meet.google.com, calendar.google.com) and names its tool. The host table is the one place a tool is named.
- An add with a known link, and the helper on, queues one `pull` ask for that line. The same link never queues twice.
- The `pull` ask calls the tool's MCP server from the home helper, keeps at most 5 lines of summary and the link, and saves it as a stack. A tool with no token marks the line "Not read" and queues nothing.
- A done `pull` queues a `split` ask on the stack. Inbox shows one row: reading, then "Ready to sort". The check screen is the one Track I uses.
- Each kept bit has `[Tool: Title](url)` and `#tool`, and links back to the line it came from.
- Each tool signs in with OAuth 2 from its plugin page. Its tokens live in `<brain>/.config/plugin-<name>-account`, mode 600. Client ids and server addresses live in `<brain>/.config/outside.env`. Nothing outside is written to.
- The `outside` skill sends a link or a pick through the same `pull` and `split`, not its own add.
- A line with an outside link shows a "From <tool>" chip, and a subject page lists its outside links in one group.

**Limits:**

- Local model only. No paid AI.
- The helper only reads outside tools. One read per link, plus "Refresh" on the owner's tap.
- Use only the words in the README list on any screen and in the skill.

**Now:** `InlineText` in `app/src/components/markdown/` already renders Markdown links. The helper queue (`engine/src/helper/queue.ts`, `jobForJournal`) and `runSplit` in `split.ts` run the journal split. The `outside` skill (`starter/.claude/skills/outside/`) adds one line through `add`, with `tools.md` per tool. The pull is built: a `pull` job in the helper queue runs `runPull` in `engine/src/helper/pull.ts`, and a note page lists its outside links (`app/src/screens/note/note-outside-links.tsx`). The OAuth 2 sign-in is built on `staging` (X12, 2026-12-29): "Connect <name>" on the plugin page, `POST /api/plugins/connect/<name>` (home server only) and the return to `/oauth/callback` (loopback only), with PKCE and token refresh. No real service was called yet.

| #   | Step                                                                                                                                                                                                                                                                                                                    | Size  | Needs        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------ |
| X12 | **Check against the real services.** The owner signs in from the home server's browser (task P). Then fix what fails: Figma may need its own client id; Slack must accept the loopback return address and the `slack_read_thread` shape; Google needs `GOOGLE_MCP_URL` and the tool names `get_event` and `get_meeting` | Small | owner task P |
