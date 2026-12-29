# Intent: Settings

**Intent:** a quiet place that shows which parts of the brain work right now, so the owner knows what to expect when something is offline.

## Problem

- Upkeep should not take space in the main screens.
- When something is offline, the owner cannot tell what still works.
- They need to see that their changes reached the home server.

## Aims

1. The owner sees whether the home server is reachable from where they are.
2. They see anything that has not synced yet.
3. They see how much storage the brain uses.
4. They control what stays private: if AI may read the notes, which words lock a note, and how much intake writes down. AI off and locked notes also hold for Claude Code in the notes folder, but not for another program on the home server: it can still read the files.
5. They can set the fingerprint lock, and how long the app waits before it locks. See [lock.md](lock.md).
6. They can see the app version and check for an update.
7. They can change how their brain looks: its name, mark, colours, type, corners and shapes, or take the setup quiz again. See [looks-spec.md](../design/brand/looks-spec.md).

## User

The owner, when something seems off or out of date, or about once a month.

## Constraints

- Settings opens on a short list of groups, each with an icon. A group opens a subpage, and a subpage can open its own subpages (owner, 2026-12-25). Nothing is put on the first page only because it has no other place.
- Settings shows statuses. Its switches are the lock choices, the AI switch and the 9-8-8 help switch ([me-and-intake.md](me-and-intake.md)). A plugin is a card with an icon that the owner connects or disconnects, with its setup and its state (owner, 2026-12-25).
- A row that only shows how the brain works inside does not go in.
- A switch works at once, with no config file and no terminal step.
- Not in the tab bar.
- The lock choices and the 9-8-8 help switch are kept on each device.
- The look is the one style setting. It changes how the app looks, never how the brain works. No sorting settings: they are fixed in code.
- No settings for things that should just work.
- An error shows in red and a warning in amber, so the owner sees at once what needs them (owner, 2026-12-26).

## Groups

In the mock C1, which the owner approved with small fixes on 2026-12-26. The owner named the groups. Privacy took the place of Sorting, because an owner can do nothing with a list of sort steps. The owner saw the Privacy page on 2026-12-26 and changed one part: "What intake writes down" is now "Intake summarization", with Full, Summary or Ignore for each part of Me.

| Group        | What it holds                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Home server  | If this device reaches it, Linked agent (with the address and token), Link a device, Storage, version, restart |
| Devices      | The list, a page for each device, Add a device                                                                 |
| App settings | For this device only: Lock, Not synced, 9-8-8 help, the app version                                            |
| Plugins      | One card for each plugin                                                                                       |
| Privacy      | AI on or off, sensitive words that lock a note, Intake summarization                                           |
| Look         | Five looks, the name, colours, shapes, title font, the quiz                                                    |

A thing that needs the owner shows above the groups and opens its page. A page with only one row moves one level up.

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- Privacy (aim 4). Steps U2h to U2n. Spec: [settings-spec.md](../design/settings-spec.md).
- The Look part (aim 7). Step L9.
- The plugin cards. Steps Y5b and Y5d.
- The Devices pages. Step W5c.
- Built today: the list of changes not synced with Sync now, the fingerprint and Lock after rows, the 9-8-8 help switch, the home server's version with Check now and Update, and this device's version with Reload.

## Open questions

1. Where Settings opens from on a small screen, in a large window, and in the menu bar popover.
