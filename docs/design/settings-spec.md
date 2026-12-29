# Spec: Settings

The mock C1 is the spec for the look and the texts: "Approved/Settings" in Storybook, `app/src/mocks/settings-page.stories.tsx`. The owner approved it with small fixes on 2026-12-26. Intent: [settings.md](../intent/settings.md). Steps: U2e to U2n in [track U](../roadmap/screens.md), L9 in [track L](../roadmap/looks.md).

## The pages (step U2e)

- The root is `/settings`. Each page below it has its own address: `/settings/server`, `/settings/server/storage`, `/settings/app`, `/settings/app/lock`, `/settings/app/unsent`. Back goes up one level.
- These parts of `screens/settings/` stay as they are and move to their new page: `CareRow`, `DeviceRow`, `FingerprintRow`, `LockAfterRow`, `HomeServer` with `useUpdate`, and the list of changes not synced.
- "Needs you" uses `useUpdate`, `useOutboxCount` and `useSyncState`. A plugin fault comes from `GET /api/plugins`.
- "Last reached" uses the time of the last sync (`META.lastSync`).
- Offline, a row that needs the home server cannot change. "Try again" (`copy.common.tryAgain`) asks the home server again.
- A row shows only when its page is built. Its own step adds it: Devices (W5c), Plugins (Y5d), Privacy (U2h), Look (L9), Link a device (W11f) and Linked agent (W12d). If a row is built first, it moves here from the Settings of today.
- Words go to `app/src/content/settings.ts`.
- Done when: tests cover each page by its address, back, each line of "Needs you" with its variant, offline, a failed update, a restart that comes back and one that does not. The tests of the update rows still pass.

## Storage and restart (step U2f, engine only)

- No route gives either one today. Both are for the owner only (`mcp: false`).
- `GET /api/storage` gives `{ recordings, files, notes }` in bytes. It counts the notes folder without `.git` and `.config`. Keep the answer for one minute, so the page does not read the disk each time.
- `POST /api/restart` answers first, then stops `brain serve`. launchd starts it again, because `com.brain.serve.plist` has `KeepAlive`. If launchd does not run the server, the route answers 409 and stops nothing. If the owner's own script runs the server (`BRAIN_JOB_CONTROL`), the 409 says to restart Brain with that script. If an update runs, it also answers 409.
- The app then asks `GET /api/update` until it answers. After 60 seconds it shows the error. It does not ask `GET /api/health`: the Worker answers that route itself, so a device away from home would see a restart that is not done.
- Done when: engine tests cover the three sizes, an empty brain, the answer before the stop, both 409 cases, and 403 for the agent token on both routes.

## AI on or off (step U2g, engine only)

- The choice lives in `<brain>/.config/privacy.json`, mode 600, as `{ "ai": true, "words": [] }`. `.config/` is not in git, and agents may not read it. With no file, AI is on and there are no words. A file that cannot be read counts as AI off, and `brain doctor` says so.
- `GET` and `PUT /api/privacy` read and write it. They are for the owner only (`mcp: false`). The log never holds a word.
- With AI off:

  | Part                                                      | What it does                                                              |
  | --------------------------------------------------------- | ------------------------------------------------------------------------- |
  | The helper (`helperConfig()` in `helper/config.ts`)       | Gives `null`, so no job runs. Jobs in the queue wait for AI on            |
  | Ask                                                       | Gives its own reason, "AI is off". `REASONS.off` says no helper is set up |
  | Meaning (`routeEmbedder()`, `embedPending`)               | Makes and gives no vectors. Search and adds go by words                   |
  | `/mcp` and the agent token (`callerOf()` in `server.ts`)  | 403 "AI is off", but not for `POST /api/add`                              |
  | `POST /api/add` with the agent token, the calendar, voice | Work as today. Hex sends its adds with that token                         |

- Done when: engine tests cover each line of the table with AI off and then on again, a file with bad text, mode 600, and 403 for the agent token on `/api/privacy`.

## The Privacy page (step U2h)

- The page and the AI row. The rows "Sensitive words" and "Intake summarization" come with U2l and U2m.
- With no agent linked, the AI row opens Linked agent. Until W12c it opens nothing.
- With AI off, the app does not use the vectors it holds.
- Done when: tests cover off with its question, on again, no agent, offline, and a search by words with AI off.

## Which notes are locked (step U2i, engine and shared code)

- One function in `engine/shared/` says if a note holds a word. It looks at the title, the text, the description, the tags and the aliases, for the whole word, in any case and in any alphabet. `holdsAny` in `settings-page-privacy-data.ts` is the start.
- A Korean word with an attached particle does not match the word alone. The owner adds that form as its own word.
- "Locked" is computed on each read. It is never written in the note, so nothing in the file shows it. `GET /api/notes` gives it with each note.
- `PUT /api/privacy` takes the full word list. A word has 2 to 60 letters. A word that is there already changes nothing.
- The app counts the notes for a new word in its own copy, with the same function. So no word goes in an address, and the count shows while the owner types.
- The app keeps the word list in its encrypted store, so notes also lock offline.
- Done when: tests cover a word in the title and in the text, part of a longer word (no match), capitals, accents, two words, a phrase, and a note that opens when its word goes.

## No AI reads a locked note (step U2j, engine only)

- **The helper.** `isPrivate()` in `helper/subjects.ts` guards split, questions and enrich today. Make one gate there for private and locked notes. Use it also in answers, groups, changes and the pull job.
- **Meaning.** Delete the vectors of a note when it locks, and make them again when it opens. The app deletes its copy at the next sync.
- **Agents.** For the agent token and `/mcp`, a locked note is not there: not in a list, a search, a link or a to-do, and a read gives 404. Filter in `loadAll()` and `readNote()` (`core/files.ts`) by the caller, with an `AsyncLocalStorage` as `runAs()` has in `core/agent-writes.ts`. `loadAll()` has about 75 uses, so do not add the filter to each one.
- A link to a locked note shows as "Locked note" in an open note. Only links are hidden. The name of a locked note in plain words stays visible to AI. To hide it, the owner adds the name as a private word.
- An agent write to a locked note answers as a write to a missing note does: the same code and the same words. So an agent cannot tell the two apart. One exception: an intake answer for a locked part gives 404, because a missing part would be made. Upkeep such as `brain index` and `brain check` still reads all notes, because no AI reads there.
- A locked journal is not split. It waits in Inbox, and the owner sorts it by hand.
- Done when: engine tests take one locked note and call each helper job, each agent tool and the vector route. None gives its title or a line of its text. The owner's own calls still give it.

## Claude Code in the notes folder (step U2n)

- A program that opens the notes folder itself does not go through the engine. So U2g and U2j cannot stop it.
- Add a hook to `starter/.claude/` that runs before each tool. With AI off, it refuses each read. With AI on, it refuses a read of a locked note, and a search that finds one. It asks `brain` for the answer, so the word list never shows.
- `ops/setup.sh --update` puts the hook in a brain that is there already, as it does for each agent file.
- **What stays open:** the hook works in Claude Code only. Another program on the home server can still read the files. `docs/` and the setup text must say so.
- Done when: tests run the hook on a read, a search and a shell command, with AI off, with a locked note, and with `brain serve` stopped (it refuses).

## A locked note in the app (step U2k)

- The note page asks for the fingerprint or the app password. The app checks both against its own store, so this works offline. With no fingerprint set up, it asks for the password only.
- The note locks again when the owner leaves the page or the app goes to the background.
- Each list shows "Locked note" when the title holds a word, and the title when only the text does. Search finds the note by words, but shows no line of it.
- To-dos and events of a locked note still show in To-dos. If not, the owner loses them.
- Done when: tests cover a list, Search, a link from another note, open by password and by fingerprint, a wrong password, offline, and a lock on leave.

## The Sensitive words pages (step U2l)

- `/settings/privacy/words` and a page for each word. This page has the same lock as a locked note.
- It comes after U2j, U2k and U2n, so the page never says a thing that is not true yet.
- Offline, the pages do not open, as in the mock.
- Done when: tests cover an add with its count, a word that is there already, a word that no note holds, a delete with notes that stay locked by another word, the lock of the page, and offline.

## Intake summarization (step U2m)

- `lensPrivacy()` and `setLensPrivacy()` in `engine/src/intake/lenses.ts` hold the level. Only the command `brain intake privacy` sets it today. Add `GET` and `PUT /api/intake/privacy`, for the owner only (`mcp: false`).
- Full, Summary and Ignore are `full`, `headline` and `skip`. The code keeps its names.
- The page shows the 9 parts of the mock. It leaves out `profile`, because the engine builds that note from the others.
- With no note for a part yet, a pick makes it (`ensureLens`).
- A change counts for new answers only. No old line changes.
- Done when: engine tests cover read, set, a bad level (400), a part with no note, and 403 for the agent token. App tests cover a pick, a pick that fails (the old level comes back), and offline.

## The Look pages (step L9)

- The "Look" page of C1, with its colours, shapes and fonts, and the name of the brain. It saves with `PUT /api/look`, the look pack that step L6 reads.
- "Take the quiz again" shows when the quiz (L10a) can open from the app. Offline, nothing on the pages can change.
- Done when: tests cover a pick of a look, one part changed ("Your own look"), a new name, a save that fails (the old look comes back), and offline.

"Linked agent", "Address and token" and "Link a device" are in [onboarding-spec.md](onboarding-spec.md), steps W12d and W11f.

When U2e to U2n, L9, W12d and W11f are built, delete the C1 mock. Keep each file that another mock imports.
