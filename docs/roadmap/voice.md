# Track W: Voice

**Intent:** the owner speaks into Hex, and a dictation that starts with "brain" reaches the brain as a journal entry for the helper to split. See [voice.md](../intent/voice.md).

**Done when:**

- `ops/scripts/hex-to-brain.sh` reads one dictation on stdin. If it starts with "brain" (any case, with or without a comma), it sends the rest to `brain serve` as a journal add, and prints nothing for Hex to paste. Any other text passes through unchanged.
- It sends with the agent token from `~/.config/brain/agent-token` (`BRAIN_AGENT_TOKEN_FILE` overrides), to `POST /api/add` with `kind: "journal"`, the same route the MCP `add` tool runs. The server address comes from `BRAIN_URL`, default `http://127.0.0.1:8787`.
- If `brain serve` is not reachable, it keeps the text in a queue file on the device and sends it on the next run. Nothing is lost and nothing is sent twice (`client_id` from a hash of the text and time).
- `setup.sh` prints the one line to add the script as a Hex output step.
- A test feeds the script a "brain" line and a plain line against a fake server.

**Limits:**

- Hex and its speech model are the owner's install. The repo does not ship them.
- No new route. The script uses the journal add that exists.

| #   | Step                                                                                                     | Size  | Needs |
| --- | -------------------------------------------------------------------------------------------------------- | ----- | ----- |
| W1  | `ops/scripts/hex-to-brain.sh` with the start-word check, the journal add, the offline queue and its test | Small | none  |
| W2  | `setup.sh` prints the Hex output step line and checks the device token                                   | Small | W1    |
