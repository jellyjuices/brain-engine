# Intent: Settings

**Intent:** a quiet place that shows which parts of the brain work right now, so the owner knows what to expect when something is offline.

## Problem

- Upkeep should not take space in the main screens.
- When something is offline, the owner cannot tell what still works.
- They need to see that their changes reached the home server.

## Outcomes

1. The owner sees whether the home server is reachable from where they are.
2. They see anything that has not synced yet.
3. They see how much storage the brain uses.
4. They see each sort step as on, off or not set up: rules, word matching, meaning matching, AI.
5. They can set the fingerprint lock.
6. They can see the app version and check for an update.
7. They can change how their brain looks: its name, mark, colours, type, corners and shapes, or take the setup quiz again. See [looks-spec.md](../design/brand/looks-spec.md).

## User

The owner, when something seems off or out of date, or about once a month.

## Constraints

- Settings shows statuses. Its only switches are one for each plugin: on or off, with its setup and its state (on, off or not set up).
- A switch works at once, with no config file and no terminal step.
- Not in the tab bar.
- The look is the one style setting. It changes how the app looks, never how the brain works. No sorting settings: they are fixed in code.
- No settings for things that should just work.

## Open questions

1. Where Settings opens from on a small screen, in a large window, and in the menu bar popover.
