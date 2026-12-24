# Track R: Remote work and the local model add-on

**Intent:** the owner runs an intake or a long job on the home server from any device, from anywhere, without Claude. The engine is for anyone, so every part works with no AI. A local model is an add-on, like the calendar. See [system.md](../intent/system.md) and [me-and-intake.md](../intent/me-and-intake.md).

**Road (owner said yes, 2026-11-20):** jobs inside `brain serve`. MCP stays as a thin door for agents. Design: [jobs-spec.md](../design/jobs-spec.md). Example setup: [local-models.md](../design/local-models.md).

**Done when:**

- With no model set up, every screen works and none shows a control that cannot run.
- The add-on turns on and off by config only. No model name or address in code.
- Away from home, the owner starts an intake on a device, answers questions, and sees the notes and to-dos it made. No Claude.
- With the add-on on, a journal entry shows in Inbox with a loading state while it is split. A tap on the done row opens a check screen. Only the bits the owner keeps are filed, each marked `· by <model>`. Nothing from a split files itself.
- The app shows each job's state. A failed job says why and offers to try again.
- A job never runs twice at once, and it survives a restart of `brain serve`.
- The tunnel check passes: the token works from outside, the rate limit answers 429, a revoked token stops at once.
- With no job running, `brain serve` stays near today's idle cost (0% CPU, about 115 MB).

**Limits:** no paid AI. No background Claude runs. Privacy rules enforced in the server. A helper never speaks first.

**Now:** spec steps 1 and 2 are in `engine/src/helper/` (config off unless `BRAIN_HELPER_URL` and `BRAIN_HELPER_MODEL`, runner, job store, one worker, the `split` kind). Found bits wait on the check screen (`/check/<id>`). Intake still runs as `brain intake` in a Claude chat. The owner's local setup is jelly (owner, 2026-12-24): `jelly serve` answers the OpenAI chat format on this home server and needs a device token. A model per job (`BRAIN_HELPER_MODEL_<KIND>`) and `ops/setup.sh --helper` are built. The new code has no live test through jelly's login yet (owner task B).

| #   | Step                                                                                                                                   | Size   | Needs          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------- |
| R1  | Tunnel check from outside, the MCP door too ([M](door.md)): 401 with no token, 403 with no Access login, a revoked token stops at once | Small  | owner go G     |
| R7  | The app says "busy" when the helper is busy, not "not running" (`app/src/content/found.ts`)                                            | Small  | none           |
| R4  | Intake in the app, on server steps. Steps 7 and 8 of [jobs-spec.md](../design/jobs-spec.md).                                           | Large  | owner task B   |
| R5  | Remove `brain intake` and `brain thread`. Update `AGENTS.md`, `brain-cli.md`, CLI help; run `brain migrate`                            | Small  | R4             |
| R6  | Start the server on demand (optional)                                                                                                  | Medium | owner wants it |
