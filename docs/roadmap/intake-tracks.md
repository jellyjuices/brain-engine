# Track N: Intake tracks

**Intent:** the first intake asks the owner to start with their work or with themselves. Each track runs until it is scoped, then hands off to the other. See [me-and-intake.md](../intent/me-and-intake.md). Specs: [intake-tracks.md](../design/intake-tracks.md) (picker, handoff, self track, mindset lens) and [intake-work-track.md](../design/intake-work-track.md) (work track).

**Done when:**

- Stage 0 asks the track question and saves `track: work` or `track: self` in `me/settings.yaml`.
- `brain intake track work|self` switches the track. Stages already done stay done.
- `brain intake status` shows the track, its next stage and the other track's state.
- The work track has stages W1 to W11 with `work-` keys. `brain intake done 3` still means the self track; `W3` and `work-day` mean the work track.
- `brain intake done work-scoped` runs the scoped check and lists what is missing.
- `brain intake save --frame work` adds `· work` to a lens line.
- A `mindset` lens exists, starts at `headline`, and has its own self stage before profile.
- A brain with no `track` value works as today, on the self track.
- The MCP tools and the app's intake screen show the track.
- A look back is set off by a shift in a new answer (a contradiction, a shift or a long-gap echo of a line 6 months old or more), by a turning point, or by a yearly look back the owner starts. Never by a clock in a normal session.
- At most one look back per session and none in two sessions in a row, unless the owner asks. Extra ones wait as threads. Hard lines never come back on their own.
- The new line sits next to the old one, which never changes. A line that held twice is `settled`.

**Limits:** no new lens for work. Old settings files read unchanged. Owner words only.

**Now:** the starter skill already has the deeper self-track questions and the stance list (landed with the specs). The engine has one stage list (`STAGES` in `engine/src/intake/lenses.ts`) and ten lenses, with mindset as stage 11 before the profile. The short exercises ([intake-exercises.md](../design/intake-exercises.md)) save their mindset lines to the mindset lens. The track value is built (N2): `track` and `tracks_done` in `me/settings.yaml`, `brain intake track work|self`, and the track in the status. A kept open question files as a line in its subject, and the check screen shows open questions (`n10a`). `brain migrate mindset` brings the mindset lens into an older brain. The work stages (N3), the scoped checks (N4), `GET /api/intake/status` (N6a) and open questions on a subject page (N10), "Answer in intake" from a subject page (N11), the look back (N7) and the yearly look back (N7b) are built.

| #   | Step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Size   | Needs                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------- |
| N6b | The app's intake screen shows the track and its stages. Mock first with `design-mock`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Medium | owner approves the mock     |
| N8  | Growth view. A lens note shows a revisiting line under the old one. A view lists every changed pair, newest first. Mock first with `design-mock`                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Medium | owner approves the mock     |
