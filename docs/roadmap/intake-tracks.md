# Track N: Intake tracks

**Intent:** the first intake asks the owner to start with their work or with themselves. Each track runs until it is scoped, then hands off to the other. See [me-and-intake.md](../intent/me-and-intake.md). Specs: [intake-tracks.md](../design/intake-tracks.md) (picker, handoff, self track, mindset lens) and [intake-work-track.md](../design/intake-work-track.md) (work track).

**Done when:**

- Stage 0 asks the track question and saves `track: work` or `track: self` in `.brain/settings.json`.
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

**Now:** both tracks, the check at the end of a track, the look back and the yearly look back work in a chat and in the `brain intake` command. The app asks one saved question at a time on the dark page of J1, with no track and no phase yet. `GET /api/intake/next` gives both tracks with their phases, and `GET /api/intake/answers` ties an old answer to its new one. No page of the app uses those two yet. The link "raw" of an answer opens the talk, read only.

**Mocks.** The owner approved both on 2026-12-26. A mock is the spec for the look and the texts. The spec in [intake-tracks.md](../design/intake-tracks.md) holds the rest, with the "Done when" lines of each step.

- J1, one question at a time: "Approved/Intake track" in Storybook, `app/src/mocks/intake-track.stories.tsx`. Spec: "The intake screen".
- K1, the Timeline in Me: "Approved/Timeline in Me" in Storybook, `app/src/mocks/growth.stories.tsx`. Spec: "Seeing growth".

| #    | Step                                                                                                                                                                | Size   | Needs            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------- |
| N6b2 | **Save and skip by phase.** The save and skip routes take the stage of a first question. A new route changes the track. Engine only                                 | Medium | none             |
| N6b4 | **Speak an answer.** The mic of J1 in the answer box                                                                                                                | Small  | none             |
| N6b5 | **Phases and tracks.** The bar, the phase name, the covered pages and the Add row of J1. Then delete the J1 mock                                                    | Medium | N6b2, N6b4       |
| N8b  | **Timeline page in Me.** The row in Me and the page `/timeline/me` of K1. It lists all the answers                                                                  | Medium | none             |
| N8c  | **Old and new in a note.** A note in Me shows an older answer under its newer one, as in K1, with the quote and the link "raw". Then delete the K1 mock             | Small  | N8b              |
