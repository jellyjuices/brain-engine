# Add button, Add panel and inputs: behaviours on main

Check list for hand-testing later slices. Paths are under `app/src/components/`. Keyframes are scoped by the CSS Module; `add-panel.tsx` reads the scoped `add-deflate` name from the module.

## Animations (keyframes name, owner)

- Blob inflates on open: `add-inflate`, pop, ease. `add-panel/add-panel.module.css`
- Todo and journal blobs morph: `add-morph`, pop, ease. `add-panel/add-panel.module.css`
- Blob outline spins forever: `add-spin`, 40s linear, not on journal. `add-panel/add-panel.module.css`
- Blob shrinks on close: `add-deflate`, fast, ease-in; its `animationend` calls `closed()`. `add-panel/add-panel.module.css`, `add-panel.tsx`
- Scrim fades on close: `add-fade`, fast, ease-in. `add-panel/add-panel.module.css`
- Kind buttons pop in: `add-arc-pop`, fast, ease. `add-menu/add-menu.module.css`
- Kind shapes spin: `add-arc-spin`, 40s linear. `add-menu/add-menu.module.css`
- Journal text edges fade while scrolling: `add-edges` plus `@property --add-fade-top/bottom`. `add-input/add-input.module.css`
- Blob moves and resizes on full-screen toggle: transition on top, width, height, margin-left, slow. `add-panel/add-panel.module.css`
- To-do blob grows when its chip row shows, and shrinks back when the row goes: transition on the outline's inset, slow. `add-panel/add-panel.module.css`
- Suggested home chips fade up in turn: `chip-rise`, slow. `add-panel/destination-chips.module.css`

## Where the panel lives

- Top-level page on a small screen (To-dos, Goals, Find, Brain): in the middle of the tab bar. `shell/tab-bar/tab-bar.tsx`
- Subpage on a small screen: there is no tab bar. The panel waits, hidden, at the bottom of the app (`layout="page"`). Nothing shows and nothing takes focus until `requestAdd()` opens it. The blob, the tool bar and the Save button then sit where they sit over the tab bar. `shell/tab-bar/tab-bar.tsx`
- Both are the same panel at one place in the tree (`<TabBar shown>`), so a page change never closes an open box or loses its words or its recording. A page that opens under an open panel or sheet goes under its back step: back closes the panel first, then leaves the page. `lib/platform/back-stack.ts`
- Wide screen: at the top of the rail, on every page (`layout="rail"`). `shell/rail/rail.tsx`
- Which page has the tab bar: `showsTabBar()` in `shell/tab-bar/tab-bar-screens.ts`. `/goals/stopped`, a Brain folder and the archive are subpages.
- A subject page has a plus in its header, "Add to <name>". It opens the kinds with the subject already set (`requestAdd({ about, into, kinds: true })`) and puts the focus on To-do. To-do and Journal link to the subject. Note opens at once, with no "which subject?" sheet. `screens/note/note-actions.tsx`
- A goal page has "Add a to-do" on its Now tab. The Timeline has its own plus.

## Tool bar (to-do and journal)

- A tool bar sits under the open box: Bold, Italic, List (journal only), Tag, Date, Mention, and Full screen (journal only) at the end. The note page uses the same bar with `variant="secondary"`: an icon and its label on the page, and To-do last. `add-panel/add-toolbar.tsx`
- A tool shows pressed while its mark or list is on at the caret. `add-panel/tool-pressed.ts`
- It is pinned to the bottom of the visual viewport, one tab bar's height above the bottom edge, so it clears the Save button. This is the same with or without a tab bar: `--vvt` + `--vvh` - `--size-tabbar` - safe area. With the on-screen keyboard up, it sits on the keyboard. `add-panel/add-toolbar.module.css`
- The text box ends above the tool bar (`--add-tools`), so it never covers the line being typed. Full screen ends there too. `add-input/add-input.module.css`
- Bold and Italic wrap the selection in `**` or `_`; tapped again on a wrapped selection they unwrap. With no selection they put the marks at the caret, caret inside. `lib/notes/markers.ts`
- List adds `- ` to each selected line, or takes it off when every line has it.
- Tag and Mention put `#` or `@` at the caret (a space first after a word) and open the suggestions. A selected word becomes the search.
- Typing `@` or `#` opens the same suggestions, as on the full Add screen (`MentionSuggestions`, `useMentions`). They show right above the tool bar.
- A pick writes what the full Add screen writes: a person or subject's name; for a to-do a date sets the When word, for a journal it writes the date. A tag stays in the text as `#tag`; on a to-do save it moves into the to-do's tags.
- Tool taps keep the keyboard up: the bar cancels `pointerdown` and `mousedown`, and each tool puts the focus and caret back in the box.
- Tool taps never close the panel: the bar sits above the scrim.
- Escape with suggestions open closes only the suggestions. Escape again closes the panel.
- The bar has no animation of its own, so reduced motion needs nothing more.

## Chip row (to-do only)

- The picked date and the suggested homes (`DestinationChips`) share one row inside the blob, right above the text box (`AddChips`, a group named "Details"). No chip covers typed text. `add-panel/add-chips.tsx`, `add-panel/add-chips.module.css`
- While the row holds a chip of either kind, the scallop grows by one row (`--size-control`) and its top moves up by the same amount. Its bottom, the text box and the tool bar stay put. With no chips, the blob keeps its size. `add-panel/add-panel.module.css`
- The grow also widens each side by half a row, so the scallop stays round while it spins. A taller-only blob would turn into a wobbling oval.
- The grow honours reduced motion: the global rule in `styles/global.css` sets every transition to 0ms, and `--motion-slow` is 0ms too.
- The row is one line and never wraps. Suggested homes that do not fit are left out. `add-panel/destination-chips.module.css`
- Chip taps keep the keyboard up: each chip cancels `pointerdown` and `mousedown` (`add-panel/keep-focus.ts`).
- The journal has no chip row. Its picked date stays in the drawer above the tool bar. `add-panel/add-drawer.tsx`
- An active goal can be a suggested chip too, with the goal icon, after the first suggested home. A tap links the to-do to the goal (`· toward`) and a second tap takes the link off. It is separate from where the to-do is saved, and the draft keeps it. `add-panel/use-add-homes.ts`

## Toasts

- On a small screen a toast shows above the tab bar. On a subpage with nothing at the bottom it sits low, just above the safe area (`low`). On a subpage with a bar or buttons at the bottom (journal, Ask, the builders, the check screen, intake, a new resource, note edit), or while the Add panel is open, it keeps the height it has over the tab bar. `hasBottomBar()` in `shell/tab-bar/tab-bar-screens.ts`
- On a page where Skip sits above the main button (steps 2 and 3 of the builders), all toasts show above Skip, so they cover neither button. `WizardStepFoot` marks its footer with `data-skip-above`. `toast/toast.module.css`
- Toasts draw under the tab bar, the rail and the panel of a subpage. With the Add panel open or editing, its scrim, blob and tool bar cover the toast. On a plain screen a toast still shows above the screen. `toast/toast.module.css`
- An error toast (`tone: "error"`) draws above the tab bar and the open Add panel, so a failed save is always seen. `toast/toast.module.css`
- A normal toast showing next to an error toast is lifted with it.
- Sheets draw above every toast, an error toast too. Sheets mount outside `#app`, and `#app` is its own layer, so no toast layer inside it can rise above a sheet. Flow toasts show after their sheet closes.
- A normal toast and the `Select` dropdown use the same layer value. The dropdown mounts outside `#app`, so it draws above every toast. `select/select.module.css`

## Rotations and scale

- Plus turns 45 degrees into a cross when open (`.addPanel.isOpen .addMain > :first-child > svg`), no turn while closing. `add-panel/add-panel.module.css`
- Plus button squashes to 0.94 on press. `add-panel/add-panel.module.css`
- Blob outline rotates 1 turn per 40s. `add-panel/add-panel.module.css`
- Kind positions: four buttons on an arc, 45 degrees apart: To-do, Journal, Note, Other. `add-menu/add-menu.module.css`

## States

- Panel classes: `isClosed`, `isOpen`, `isClosing`, plus `data-mode` (`closed`, `open`, `todo`, `journal`, `note`) that the tab bar reads. `add-panel/add-panel.tsx`
- Label "Add" hidden whenever not closed. `add-panel/add-panel.module.css`
- Button label becomes Save when editing, Close when open. `add-panel/add-panel.tsx`
- Blob shapes: add (cookie), todo (scallop), journal (house). `add-panel/add-panel.module.css`
- Journal blob is 120vw, and at most 120dvh so the words stay on a wide screen; full screen makes it fill the height. `add-panel/add-panel.module.css`
- Note uses the journal box in the note shape, made larger so the words and the tool bar stay inside it. Tap Note: a sheet asks "Add a note to which subject?" first. Close the sheet and the menu stays. A pick opens the box with the placeholder "Write a note for <name>". Save writes it into that subject's own note, under `# Notes`, with the date, through `POST /api/note-entry`. No journal entry. The toast says "Added to <name>" with Undo. `add-panel/use-add-note.ts`, `add-panel/write-add.ts`, `lib/flows/add/create-flow.ts`

## Click-away and keyboard

- Scrim click closes. `add-panel/add-panel.tsx`
- Escape closes, while open or editing. `add-panel/add-panel.tsx`
- Cmd+Enter (Ctrl+Enter off a Mac) saves. Shift+Enter is a line break. Enter alone never saves. `live-input/use-live-text.ts`, `lib/platform/keys.ts`
- Cmd+B and Cmd+I (Ctrl off a Mac) bold and italicize. Cmd+Z undoes and Cmd+Shift+Z redoes, in steps the box keeps itself, so a redraw of the marks never breaks undo. `live-input/use-live-text.ts`, `lib/notes/undo-steps.ts`
- The Escape key listener is `useEscape` in `hooks/use-escape.ts`; the note page uses it too.
- Closing blurs the text box, then waits for `add-deflate` to end. `add-panel/add-panel.tsx`
- When `requestAdd()` opened the panel, the focus then goes back to what had it, such as the plus in the page header. `hooks/use-return-focus.ts`
- Tap on button: closed opens kinds, open closes, editing saves (empty text closes). `add-panel/add-panel.tsx`
- Saving disables the button (`aria-busy`). `add-panel/add-panel.tsx`
- "Other" kind closes and goes to `/add`. `add-panel/use-add-panel.ts`
- With an on-screen keyboard, the tab bar hides unless todo, journal or note is open (`[data-keyboard]`). `shell/tab-bar/tab-bar.module.css`

## Hold and drag

- Hold 400ms on the Add button opens the kinds. `add-panel/use-hold-to-pick.ts`
- Drag to a kind and let go picks it. `add-panel/use-hold-to-pick.ts`
- Let go outside every kind, or on Add itself, closes. `add-panel/use-hold-to-pick.ts`
- The click after a hold is swallowed (`takeClick`); long-press menu and touch callout are off. `add-panel/use-hold-to-pick.ts`, `add-panel.module.css`

## Text inputs

- Todo and journal boxes are `contentEditable="plaintext-only"` with placeholder from `data-placeholder`, spell check on and a capital at the start of a sentence. The note page's editor is the same box with `variant="secondary"`. `add-input/add-input.tsx`, `live-input/use-live-text.ts`
- Box takes focus on the next frame after opening, with the caret after the last word of a kept draft. `add-panel/use-add-area.ts`
- Full-screen toggle (journal only), at the end of the tool bar, keeps the caret in view after the transition. `add-panel/add-expand-button.tsx`, `add-panel.tsx`
- Fields use border focus colour, no outline offset. `field/field.module.css`
- Search input has no native clear button; own clear button. `field/field.module.css`
- Composer textarea has no outline on focus. `field/field.module.css`
- Sheet inputs use the page background. `field/field.module.css`

## Reduced motion

- Spin on blob outline and kind shapes stops. `add-panel.module.css`, `add-menu.module.css`
- Durations go to 0ms through tokens and a global rule. `styles/global.css`, the tokens

## Wide screens

- Add sits at the top of the rail as a row with a label. `add-panel/add-panel.module.css (`layout="rail"`)`
- While the panel is open, its one button (Close, Save or Done) comes down to the bottom centre of the box, where it sits on a small screen. Its label is hidden. The rail keeps the space of the row, so the links do not move. When the panel has closed, Add is back in the rail. Only the place changes: the order of the parts, the focus and Cmd+Enter stay the same. `add-panel/add-panel.module.css`
- The tool bar is centred on the blob. `add-panel/add-toolbar.module.css`
- Full screen keeps the words in a centred column, above the tool bar and the Save button. `add-input/add-input.module.css`
