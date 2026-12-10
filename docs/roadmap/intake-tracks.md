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

**Now:** the starter skill already has the deeper self-track questions and the stance list (landed with the specs). The engine has one stage list (`STAGES` in `engine/src/intake/lenses.ts`) and ten lenses, with mindset as stage 11 before the profile. The short exercises ([intake-exercises.md](../design/intake-exercises.md)) save their mindset lines to the mindset lens.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| N2 | Track value. `track` and `tracks_done` in `me/settings.yaml`. `brain intake track work\|self`. Status shows the track. No value means self | Medium | none |
| N3 | Work stages. A `track` field on each `STAGES` entry, W1 to W11 with `work-` keys. `findStage` takes `W3` and `work-day`. Status picks the next stage by track | Medium | N2 |
| N4 | Scoped checks. `brain intake done work-scoped` runs the 7 lines in the work spec. The self check (stages 1 to 7 done or skipped) hands back to work | Medium | N3 |
| N5 | `--frame work` on `brain intake save`. Starter skill: stage 0 asks the track; add `stages-work.md` from the work spec | Small | N3 |
| N6a | A new `GET /api/intake/status` route (and so an `intake_status` MCP tool) returns the status with the track | Small | N3 |
| N6b | The app's intake screen shows the track and its stages. Mock first with `design-mock` | Medium | N6a, owner approves the mock |
| N7 | Look back. `brain intake save --revisits <line id> --held\|--changed` saves a line linked to an old one. `brain thread add --revisits <line id>` saves a look-back thread. Each lens line keeps its look-back state (last looked at, times held, `settled`). `brain intake related "<answer>" --lens <lens> --json` returns old lines in that lens and about the same subjects, 6 months old or more, for the helper to check for a contradiction or shift. The session file records whether a look back happened, so the next session knows. Test the session caps, `settled`, and that hard lines never come back | Medium | none |
| N7b | Yearly look back. Status shows "A yearly look back is ready" when lines pass the yearly table in the tracks spec. `brain intake look-back --json` lists look-back threads, then old lines, lens by lens | Small | N7 |
| N9 | Done 2026-12-10. Open questions and goal to-dos from an answer. The summary has `questions` and a to-do `toward` from the list of goals not done. A kept question files as `- <date> · open · <question>` in its subject | Medium | none |
| N10 | The check screen shows open questions and a to-do's goal. A subject page shows its open questions. Mock: `app/src/mocks/open-questions.stories.tsx` | Medium | N9, owner approves the mock |
| N11 | The intake asks an open question back about a subject it already talks about. An answer closes the line (`open` becomes `done <date>`) | Medium | N9, N10 |
| N8 | Growth view. A lens note shows a revisiting line under the old one. A view lists every changed pair, newest first. Mock first with `design-mock` | Medium | N7, owner approves the mock |
