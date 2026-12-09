# Track U: Screens left

**Intent:** each tab does what its intent doc says. See the areas table in the [README](../intent/README.md).

**Done when:**

- Each area in the README has a screen that meets its intent doc.
- No route points at an old screen, and the old screens are gone.
- A draft typed on a device survives a closed app and a lost signal.

| # | Step | Size | Needs |
| --- | --- | --- | --- |
| U1 | Page, decision page, Connections | Large | none |
| U2 | Brain tab, Settings | Small | `design-mock` first |
| U3 | Saved own views and the Edit view sheet | Medium | an API for saved views |
| U4 | Drafts kept on the device, synced with `save_draft`, the Add boxes included ([one-editor-spec.md](../design/one-editor-spec.md)) | Small | none |
| U5 | Delete old screens: `today`, `report`, `write`, `new`. `inbox` stays: it is the live Inbox | Small | U1, U2 |
| U7 | Edit rethought: the edit view holds only free text (about, why, when, the body). Tags, status, links and related notes change on the note's own page, never in edit. Owner explores it with an agent | Medium | `design-mock` first |
| U6 | Goals rethought as a whole: what a goal holds, how it shows, and how to-dos, notes and goal ideas join it. After every other step | Large | `design-mock` first |
