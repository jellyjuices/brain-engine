---
description: Design system, naming, styles and on-screen words for the web app parts and screens.
paths:
  - "app/src/components/**"
  - "app/src/screens/**"
  - "app/src/shell/**"
  - "app/src/styles/**"
  - "app/src/content/**"
---

# Web app UI

The app must look like one app: one idea, one part, one size, one word. If you find two parts for one idea, merge them when you touch them, or at least add no copy.

## Before you build a part

1. Find it in the list below. Use it. Read its props in its `.tsx` file.
2. If it is close, add a prop or variant to it.
3. Only if nothing fits, make `components/<part>/` with one `<part>.module.css`, and add a line here.

If a screen part is needed in a second place, move it to `components/` first. Reason: copies are the main cause of drift.

Idea: part. Parts live in `components/<part>/` unless a path is given.

- Button: `Button`. Icon-only button: `IconButton`, always with `label`. A link that looks like a button (`tel:`, `sms:`): `Button href`. A button that starts a run: `busy` with `busyLabel` hides its word, shows only the spinner and keeps the width. A button that opens another company's sign-in: `Button brand` (`cloudflare`). The brand colour lives only in `button.module.css`.
- Steps that run or that the owner goes through, top to bottom, with a line that grows as each one finishes: `Stepper`. Give each step a title, a state (`waiting`, `busy`, `done`, `failed`, `current` for where the owner is, `later` for a skipped step) and an optional `detail`. The parts of a longer flow, side by side: `Stepper direction="row"`. Never a stack of cards.
- One step of a wizard: `WizardStep`. Inside a page that already shows the title and the progress: `WizardStep nested`.
- A drawing for a setup moment: `HomeScene moment` in `components/illustration/`. The star is the agent: in the house it runs on this computer, on a cloud it is online. On an empty page, `EmptyState illustration` with `OfflineIllustration`, `ErrorIllustration` or `TimelineIllustration`.
- A new drawing: build it from the `ink-*` parts. One line colour, paper, and the character colour as the only accent, on the ground. Use only the `--drawing-*` tokens, so each look gives its own colours. Never a `--color-*` token in a drawing. One brain in each drawing, always the `Brain` part at its one size and line. The brain keeps its mouth closed. The person or the star opens its mouth only when it talks. No motion that repeats.
- Icon: `Icon`.
- A pairing QR with its typed code, which renews itself: `PairCode` in `components/pair-code/`. The 4 symbols that both devices show before an approval: `PairSymbols` in `components/pair-symbols/`. Never show them without their names.
- Kind of thing (to-do, journal, person, place): `KindIcon` or `ListRow shape`. Get the shape and icon from `typeLook()`, `folderLook()` or `kindLook()` in `lib/notes/kinds.ts` and spread it into the part. Add a new kind there, and give it a shape in `kindShapes` in `app/tokens/shape-roles.ts`. One shape per kind. Two kinds never share a shape. The `add` shape is only for the add button. A device of the owner: `deviceLook("phone")`, one shape for all device types. A wait or an error takes the place of the shape: `state="busy"` or `state="failed"` on `KindIcon` or `ListRow`, and the sub line says it in words.
- Time that runs out: `ProgressBar countdown`, with the time left in words under it. `tone="alert"` for the last part.
- Add button and its quick add: `AddPanel` in `TabBar` (hidden on a subpage) and in `Rail` on a wide screen. Open it from a page with `requestAdd()`.
- Text you format as you type (bold, italic, list, names, undo): `AddInput` with `useLiveText()` from `components/live-input/`. On a page, `AddInput variant="secondary"`. Its tool bar is `AddToolbar`, with `variant="secondary"` on a page.
- A value to copy, such as an address or a token: `CopyRow`. The address and token of the linked agent: `AgentTokenList` with `NewTokenButton`, in `components/agent-token/`.
- Tappable line: `ListRow`. Its one state mark, the accent dot: `ListRow mark` with the mark's label. A row that shows its life area colours in the kind's shape: `ListRow shape areas`.
- A locked note in a row: `ListRow locked`, with the title from `shownName(note)` in `lib/notes/locks.ts`. A page that shows a note's text: put `NoteLock` around it. The lock itself, with its ways to open: `LockGate` with `useLockGate()`. Ask for the app password: `askPassword()` in `lib/flows/lock/`.
- The "N to sort" banner on To-dos: `InboxBanner` in `shell/inbox-banner/`. It opens the Inbox screen. Words on screen say Inbox, never Unsorted. The engine route keeps the name `/api/unsorted`.
- A journal entry or intake answer the helper reads, in Inbox: `FoundRow`. Checking what it found: the check screen at `/check/<group id>`.
- Drag to reorder cards or rows, with a handle and arrow keys: `ReorderList`.
- Group of rows: `List` (`outlined` on a screen, `plain` for to-do lines, `ghost` in a sheet, `menu` for a sheet menu, `tiles` for separate small boxes in 2 columns, `gallery` for cards in as many columns as fit). It wraps each child in an `<li>`. Rows never draw `<li>`.
- Line between menu groups: `ListDivider` inside `List variant="menu"`.
- Menu of actions in a sheet, with steps or a tick (`selected`): `MenuGroups`. It draws the `List`, the rows and the dividers, and focuses the first row.
- Tag, count, removable value: `Chip` (`tag`, `check`, `accent`). Row of chips: `Chips`. A to-do's priority mark (High accent, Low quiet, Normal none): `PriorityChip`.
- Screen header: `PageHeader`. A sentence that explains the page goes under the title with `sub`. `kicker` is for one or two words above the title. Group header or group label with a count: `SectionHeader`. A small subheading close to its content: `SectionHeader size="sm"`. A field or fact label keeps its own style in its part.
- Notice with one action: `Banner`. Something went wrong: `Banner tone="alert"`. Only an overdue date uses `--status-late`.
- A problem in a row: an error (it failed, or it cannot be reached) is red, `ListRow variant="danger"`. A warning (it waits, or it needs the owner soon) is amber, `ListRow variant="warning"`. Never plain or accent colours for a problem.
- Sheet: `openSheet()`, `confirmSheet()`. Sheet top: `SheetHead`. Sheet buttons: `SheetActions`, primary last. On one line, with the last button growing: `SheetActions inline`.
- Pick one from a list: `Select`. Sheets, sheet menus and `Select` are a bottom sheet on a small screen and a dropdown on a large one, by CSS only.
- Short message after an action: `toast()` from `components/toast/toast-store.ts`.
- Type a value: `TextField`. Long text: `TextArea`. Search: `SearchInput`. Search with suggestions: `Combobox`. Never a new search box.
- Pick a note or person: `SearchList`. In a sheet: `pickNote()`. In another sheet: `PickField`.
- Pick many tags for a line, with ticks and an "Add <words> as a tag" row: `TagPicker`. Each picker has its own search words in `content/line.ts`.
- Pick a day: `DateField` in a form, `Calendar` alone. Say when: `WhenPicker`. Ask for a birthday: `birthdaySheet()`.
- A link to an outside tool (Figma, Slack, Meet, Calendar): find it with `outsideLinks()` from `@shared/outside.ts`, never a second host list. "From <tool>" in a to-do line comes from `outsideFrom()`, the Open and Refresh rows from `outsideItems()`, and a link alone opens `outsideSheet()`, all in `components/outside/`. Tool words: `copy.outside`. Tool icon: `toolIcon()` in `lib/notes/outside.ts`.
- Change a to-do or sort a capture: `todoSheet()`, `inboxSheet()`. Sort the Inbox row after row in one sheet: `sortRunSheet()` through `sortInbox()` in `lib/flows/inbox/sort-run-flow.ts`.
- Suggest a note while typing `@` or `#`: `MentionSuggestions` with `useMentions()`. A person named in text: `Mention`.
- Note text: `Markdown`. Subject summary on a note: `SubjectCard`. Fact on a note: `Fact`, `AddFact`.
- Pull down to refresh: `PullToRefresh`. Sync state line: `SyncStatus`. Bottom tabs: `TabBar`. Padded box: `Panel`. Load a text file: `FilePicker`.
- To-do line: `TodoRow`. For a `TodoRef` from `makeTodo()`: `TodoRefRow`. For a decision with a date in a to-do list (no circle, no menu): `DecisionRow`. For an event: `DecisionRow look={kindLook("event")}`. Give `href` when the row opens beside the list, so a new tab works.
- A list and the open thing side by side from 70rem, one at a time below: `DesktopSplit` in `shell/split/`, with `useOpenItem()` for which row is open and `useDesktopLayout()` for the width. The open row is `open` in the address, which `screenKey` leaves out.
- An intake answer with its older answers under it: `AnswerEntry`.
- Properties of a to-do or a note (date, "Linked to", priority): `PropertyList`, with the rows from `lib/notes/properties.ts`.
- Edit a to-do or a note in a sheet: `editSheet()` in `components/edit-sheet/`, through `editTodo()` or `editNoteSheet()`.
- Edit a subject, journal or goal on its page: `EditPage` in `screens/note/`. Open it with `openEditor()`, close it with `leaveEditor()`, and send while the owner types with `useAutosave()`. A new journal entry at `/journal` is the same page: `NewEntryScreen`. A tool of its own goes in `ownTool`, and a page with no title yet has a `titleHint`.
- Text with names and tags in an editor: `useNoteText()` with `AddInput` and `TextToolbar`, all from `components/live-input/` but `AddInput`.
- Pick what a thing links to: `LinkStep` in `components/picker-sheet/`, with `linkChoices()`. Pick one day in a sheet: `DayStep` in `components/calendar/`.
- Targets or to-dos on the edit page of a goal, where a tap edits the line: `EditRows` in `screens/goal/`. Its date, areas and why: `pickGoalDay()`, `pickAreas()` and `pickWhy()`.
- A filed fact or feeling line on a note page: `FiledLineRow`, with a Delete row action. It calls `deleteFiledLine()` in `lib/flows/todos/line-flow.ts`.
- When a to-do is due: `WhenChip`. Build its label with `whenLabel()` from `lib/notes/when-label.ts`.
- Add or change a target of a goal, with its rows: `targetSheet()` through `editTarget()` in `lib/flows/goals/target-flow.ts`.
- Ask for one line of text in a sheet (a new to-do, a new goal): `oneFieldSheet()`. For a key: `secret: true` in its words. Long text: `multiline`. Text that can be empty: `optional`. A line that answers as the owner types, and can refuse the words: `help`. Ask before typed words are lost: `leaveUnsaved()`.
- Goal ideas the helper kept: one `Banner` on Goals, "See" opens `goalIdeasSheet()` (rows, then Make a goal or Decline in the same sheet) through `seeGoalIdeas()` in `lib/flows/goals/goal-ideas-flow.ts`. Make a goal calls `addGoal(idea)`, which opens the "Add a goal" sheet with the words of the idea.
- Nothing to show: `EmptyState`. A drawing on top: `illustration`, with a part from `components/illustration/`. What to do, in order: `steps`.
- Rows that still load, when the page shape is known: `SkeletonList` with one kind per row. Give `label` to the first list on the page only. The header and section titles stay real.
- A plugin: `PluginCard` in a `List variant="gallery"`, one tap target that opens its page. Never a switch. Its state (`available`, `connected`, `broken`, `planned`) shows in the fill of its rounded icon tile, and in words from `PluginStatus`. On its page: `PluginIcon size="lg"`. No icon given: the puzzle piece. While the cards load: `SkeletonCards`.
- 9-8-8: `CareScreen` at `/care`. An intake or journal save goes there through `saveWithCare` in `lib/flows/save/care-flow.ts`. Never draw a second care screen. Its call and text buttons are `CarePanel`, which the check screen also shows for a care answer. Settings turns it off per device: check `careOn()` from `lib/platform/care.ts` before any 9-8-8 line.

## Variants

- Change a look with a prop, never a second part or a one-off class.
- `size`: `sm`, `md`, `lg` (default `md`). `variant`: `primary`, `secondary`, `outlined`, `ghost`, `danger`. Use only these names, except the list and chip names in the parts list above (`List`: `plain`, `menu`; `Chip`: `tag`, `check`, `accent`).
- CSS for a variant is a class named for the value (`.primary`), set with `clsx`. The base class holds what variants share.
- A part takes data (`title`, `sub`, `icon`, `end`) and draws its own layout. Callers do not pass hand-built markup.

## Look

The code is the source of truth for every value. This file names where values live, never what they are.

- Tokens live in `app/tokens/*.ts`. `app/tokens/design-tokens.css` is built from them. Tokens cover colour, font family, font size, line height, space, radius, shapes, control size, layout and motion. Nothing else is a token.
- Use a token when one fits. A value used in one place stays in that part's CSS, not in the tokens. Never add a token for a single use.
- Type: pick a `--font-size-*` and a `--font-leading-*` step, and write the weight as a number. Match an existing part that plays the same role so the same role looks the same everywhere.
- Spacing: use the `--space-*` scale. Screen sides use `--layout-gutter`.
- Tap targets are at least `--size-control` tall.
- Units: no `px` and no hex in any `*.module.css` or `src/styles/global.css`. Use `rem` and colour tokens. Stylelint blocks both. Never use pure black (`black`, `#000`, `rgb(0 0 0)`). Use `--color-neutral-900`, with `color-mix()` for see-through shades.
- Colour: use a role token (`--background-*`, `--text-*`, `--border-*`, `--status-*`). A one-off tint is a `color-mix()` on a role token where it is used.
- Theme: light or dark comes from the device. Parts never check the theme. The tokens swap. The one exception is intake, which is always dark with its sheets: it sets `data-theme="dark"` on the page root while it is open.
- Any group of items is a `List` of rows. Dividers come only from `List` or `ListDivider`. A row never draws its own border or box.
- Sheet menus: no line inside a group, a `ListDivider` between groups. Archive, delete and cancel are last, `variant="danger"`.
- A box is one step off what it sits on: `--background-secondary` on a screen, `--background-primary` in a sheet.
- Icons: import the Phosphor `…Icon` part from `@/components/icons/phosphor/index.ts` and pass it (`<Icon icon={PlusIcon} />`). Never import `@phosphor-icons/react`: it ships all 6 weights of each icon, and lint blocks it. Type props with `type Icon as PhosphorIcon`.
- The folder `components/icons/phosphor/` is generated and not in git. `npm run icons` (`app/scripts/phosphor-icons.ts`) builds it with only the weights the app draws. The dev, build, typecheck, test, Storybook and quick gate scripts run it first. Run it by hand when you add an icon or a weight while a dev server runs. An icon drawn as a tag, or as `<Icon icon={PlusIcon} weight="bold" />`, keeps exactly the weights written there. An icon passed any other way keeps regular and each weight that a `weight` prop or a `…Weight` value names anywhere in the app. A weight the build did not keep throws in dev and in tests, and draws the first kept weight in the built app. No icon name strings. One meaning, one glyph. Size an icon where it is used.
- A chevron means "opens a next step". Back is an arrow, top left. Close is ×, top right of a sheet. The primary action is last and full width. Other actions are `outlined`.
- One surface at a time. Never stack a sheet on a sheet.
- Dates: `longDate()`, `niceDate()` from `lib/notes/model.ts`. Note-type lists and icons live in `lib/notes/`.
- Hover: write `:hover`, then undo it in a local `@media (hover: none)` below. No shared hover helper.
- No `text-transform: uppercase`. Values that change all the time go on the element `style`, not a CSS rule.

## Experience

- Keep the crafted parts. The Add panel, its blob shapes, motion and tool bar took a long time to tune. A new idea fits into a slot that exists (the tool bar's drawer, a sheet, a builder step). Never redraw a part to add a feature.
- Show where it went. After any add or move, the toast names the place: "Added to <place>", never just "Saved".
- One idea per row. A list row holds the item and at most one small state mark. Choices and details go in a sheet behind a tap. No buttons or chips crammed into a row's end.
- A state is a mark, not a sentence. A suggested sort is a dot in `--background-accent`. Do not explain why the app guessed.
- A suggestion is labelled "Suggested sort" with `SparkleIcon`. The owner's own pick never shows a sparkle.
- Sheet order, top to bottom: a small context line with its icon, a title that asks the action ("Add to Health (topic)?"), the item itself as its real row, the primary action, then the way out ("Somewhere else").
- Quick picks while typing are `Chip variant="accent"`: `AtIcon` for a person or subject, `HashIcon` for a tag. They sit in their own row in the blob, right above the text box, never over typed text. The blob grows up to fit the row; the text box and tool bar stay put. Centred. They fade up in turn as they are found. Use `DestinationChips` from `components/add-panel/` with `homeGuesses()` from `lib/notes/home-guess.ts`. A tapped chip is the to-do's home and shows `CheckIcon`. The `@`, `#` and date suggestion lists stay in the tool bar's drawer.
- On a dark or accent surface, use the accent-soft chip so it matches the tool buttons. Never a grey chip on the blob.
- Pick many from a list: `ListRow checked`. It draws a checkbox on the left, green when checked, and sets `aria-pressed`. Pick one: a `CheckIcon` in `end`.
- Picking subjects looks like the `@` drawer: rows with the kind's `KindIcon` and icon (spread `typeLook()`), the type as secondary text, a tick when picked. Multi-select. A "Suggested" group comes first, then the rest.
- Pick notes to add to a subject: an Add pill in the row's end (`Chip`), "Added" with `CheckIcon` once picked. This is the one place a chip sits in a row's end.
- Wizard steps fill the screen. The buttons sit at the bottom. A new person, place or thing is a three-step builder at `/build/<kind>` (name, what it goes with, notes to add). A new goal is one sheet, `addGoal()` in `lib/flows/goals/add-goal-flow.ts`. `WizardStep` draws the same `PageHeader` as intake (back arrow top left, step count at the end). A button that saves says the action ("Add person", "Add <name> to <area>"). Every step after the first saves nothing until tapped and has Skip.
- A resource's page is the note page: `FileBody` and `FileResults` take the place of the body. A section still waiting on an ask shows a busy `ListRow`. Its words say it waits for a helper; never say it is working when nothing runs.
- A picked or done state is green (`accent`) and past tense: "Added", with `CheckIcon`.
- A helper answer shows as plain sentences in large type on an accent-soft card, labelled "Helper" with `SparkleIcon`. The notes it came from follow as rows (title, date, the line). Never show a raw path or a `path:line` cite. A helper action uses `SparkleIcon`.
- In Search, the helper's answer is always the second card: after the subject card or the Open timeline row, before the other results.
- Search answers only a question: text that ends in "?" or starts with a question word. A plain search gets no answer offer. Ask stays one tap away in the header, and that button is disabled when the helper is off.
- When the helper goes off, a helper-only screen goes back with a toast. Never show a dead screen the owner cannot reach.
- A view of lines from other notes (Timeline) is only a view. A tap on a line gives Edit and Delete, as the note options sheet does. Its header has a plus to add, which goes to Today and the subject. The Timeline in Me has no plus, and a tap opens the note, because an old answer never changes.
- Only the top-level pages (To-dos, Goals, Search, Brain) have the bottom nav. A subpage has a back arrow and no bottom nav.
- A picker for a date, a mention, a tag, a priority or a subject is always the shared sheet or step. Never draw a new one, also not in a mock.
- When an action fails, say what happened, what is safe, and give a button for what to do next. "Try again" alone is not enough.
- A tag that shows with `HashIcon` has no `#` in its words.
- A page that writes one thing (a new resource) has Done at the top right of its header, not at the bottom. The bottom nav is hidden there. The title field is one display size under the header title.
- Ask is a chat. The empty screen shows the text box in the middle. After the first question it moves to the bottom, and each question shows above its answer.
- An icon shape in a row uses the default entity background (`KindIcon`, accent soft). No white icon squares beside entity rows.

## Naming

- Files and folders kebab-case (`todo-row/todo-row.tsx`). Components PascalCase. Sheet openers camelCase ending in `Sheet` (`todoSheet()`). A function that opens a sheet to pick one thing starts with `pick` (`pickNote()`).
- A folder is named after its main part. Sheet step files start with the sheet name and end in `-step` (`todo-date-step.tsx`).
- Name a part for what it is or does. Read what it renders before you name it. Never name it for how it looks or moves: no `line`, `blob`, `arc`, `shape`, `box`.
- The last word says the role. One role, one word:

| Last word         | Means                                          | Example                                   |
| ----------------- | ---------------------------------------------- | ----------------------------------------- |
| `Row`             | a tappable row in a list, built on `ListRow`   | `TodoRow`, `TargetRow`                    |
| `Entry`           | a dated record of text                         | `TimelineEntry`                           |
| `Link`            | a link to one place                            | `NoteLink`, `TimelineLink`                |
| `List`            | a list of rows                                 | `SearchList`                              |
| `Sheet` / `Step`  | a bottom sheet / one step in a sheet or wizard | `TodoSheet`, `TodoDateStep`, `WizardStep` |
| `Menu`            | a list of actions                              | `AddMenu`, `MenuGroups`                   |
| `Picker`          | chooses a value                                | `WhenPicker`                              |
| `Input` / `Field` | a form control / a control with its label      | `AddInput`, `TextField`                   |
| `Button`          | a button                                       | `IconButton`, `ToolbarButton`             |
| `Bar` / `Toolbar` | a strip across the screen / a strip of buttons | `TabBar`, `ProgressBar`, `AddToolbar`     |
| `Chip`            | a small inline label                           | `WhenChip`                                |
| `Status`          | live status text                               | `SyncStatus`                              |
| `Header`          | the top of a page, sheet or note               | `PageHeader`, `NoteHeader`                |
| `EmptyState`      | the nothing-here message                       | `EmptyState`                              |

- Standard pattern, standard name: `Combobox`, `Checkbox`, `Toolbar`, `PullToRefresh`, `SwipeActions`.
- Routes are named for the screen (`/add`, `/journal`), and the screen folder matches the route.
- Class names are camelCase in the part's CSS Module (`.todoDue`). States start with `is` (`.isLate`). Variants are the value (`.primary`).
- Props say what they hold. Events start with `on`.

## Words on screen

- Every word, `aria-label`, placeholder and toast lives in `src/content/*.ts`. Import `copy` from `@/content/index.ts`.
- Words with a slot are a function with a template string: `remove: (name: string) => \`Remove ${name}\``. Call it: `copy.common.remove(name)`.
- Pick the file by where the words show. Shared words go in `common.ts`. Reuse a key first. Keys are camelCase (`pickDay`), and a key says the same word as its text.
- Use only the "Words the owner sees" in `AGENTS.md`. The map of old and new words is `docs/design/words-spec.md`. Buttons are verbs. Short toasts. Canadian spelling.
- Action first. A title or question says what will happen ("Add notes to <name>?"). The secondary line gives context ("To-dos and notes that already name <name>.").
- Name the thing. Never "these", "it" or a bare count. A button says verb, what and where: "Add 2 to <name>", not "Link 2".
- Use the real name of the note, never a role ("the new user", "the subject").
- Say what kind of thing a list holds ("to-dos and notes"), not a code word ("entries", "items").
- Pick one verb for one action and keep it through the flow: the pill, the hint and the button all say "Add".
- No reasons the owner did not ask for ("3 other to-dos are in Health"). If they want why, it is one tap away.
