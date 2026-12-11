# Setup helper: spec for the builder

Status: draft for the owner, 2026-12-06. Roadmap steps: L10a and L10b in [track L](../../roadmap/looks.md). The look pack and the dials: [looks-spec.md](looks-spec.md).

The mock is [setup-helper.html](setup-helper.html). It is one file with no build. Open it in a desktop browser. Add `#step-N` to the address to jump to step N with sample answers. Add `#step-14-open` to open the last screen with the dials open. The mock is the design. Build it to look and move the same.

## What it is

- A one-time flow on the computer that will be the home server. It is not part of the phone app.
- `ops/setup.sh` starts it with `brain setup`. It sets up the brain, picks the look, then opens the app on this computer for the first intake and closes for good.
- Desktop only: 1280 px wide or more. On a smaller screen it shows one line: "Open this on the computer that runs setup."
- Later changes go through Settings, "Look" (L9). The helper never comes back.

## How it runs (L10b)

1. `setup.sh` checks for a desktop session. With no desktop, it asks today's terminal questions and stops here.
2. `setup.sh` runs `brain setup`. It starts a server on `127.0.0.1` on a free port and opens the default browser at that address with a one-time token in the URL.
3. The server serves the helper page (L10a) and three routes. Each route checks the token.

| Route                     | Does                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `POST /setup/pick-folder` | Opens the system folder dialog on this computer and returns the path, or `null` if the owner cancels |
| `POST /setup/answers`     | Takes the answers (below), checks them against a schema and returns `ok`                             |
| `GET /setup/preview`      | The real To-dos screen, as in `lab.html?view=screen`. The page sends it the dials with `postMessage` |

4. After `POST /setup/answers` the server prints the answers as JSON on stdout and stops. `setup.sh` reads them, makes the folder and the config, and writes `me/look.json`.
5. If the owner closes the tab, the server stops after 30 minutes with no request. `setup.sh` then falls back to the terminal questions.

### The folder picker

The mock shows a fake sheet with Home, Documents, Desktop and iCloud Drive. The real helper opens the system dialog instead:

- macOS: `osascript -e 'POSIX path of (choose folder with prompt "Where should your notes live?")'`.
- Linux: `zenity --file-selection --directory`, when it is there.
- No dialog tool: the page shows a text field with `~/brain` in it.

The tick box "Make a new folder called “brain” in it" stays on by default. With it on, the path is the chosen folder plus `/brain`. The default answer, with no pick, is `~/brain`.

### The answers

```json
{
  "folder": "~/brain",
  "quiz": { "3": 0, "4": 1, "5": "skip" },
  "temperament": "owl",
  "look": {
    "version": 1,
    "brand": { "name": "Ottilie", "glyph": "lobes", "lookName": "Ube Ice Cream" },
    "palette": { "accent": { "hue": 268, "chroma": 1.3 }, "neutralHue": 268 },
    "radius": { "step": 4 },
    "shape": { "set": "today", "softness": 6 },
    "type": { "display": "hedvig" },
    "mode": "auto"
  }
}
```

`look` is the full look pack from [looks-spec.md](looks-spec.md). `setup.sh` writes it as is. `quiz` and `temperament` go to the log only. Nothing else keeps them.

## Reach it from outside: not in the helper

The helper never asks about Cloudflare, a domain or the MCP door. Nobody puts an empty brain online. After the helper, the owner does the first intake in the app on this computer. Then "Use it on your phone" in the app puts the brain online and pairs devices. Spec: [no-domain-spec.md](../no-domain-spec.md), parts 2 and 3. The MCP door is part of that step. The local model question leaves the helper too. A local model stays possible as a job ([local-models.md](../local-models.md)), set up by hand.

## Look and motion (L10a)

| Part           | What it does                                                                                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ground         | `#0e1011` with the app's own grain noise and nothing else. No box, no board, no fog                                                                                                                                                                     |
| Grain motion   | The grain layer is larger than the screen and moves 200 px by 120 px over 46 s, then repeats. Slow enough to feel, not to watch                                                                                                                         |
| Progress bar   | 3 px line on the top edge. It fills from step 0 to the last step                                                                                                                                                                                        |
| Text           | Courier Prime. The question types itself out with a blinking block caret. Centred, 600 px wide                                                                                                                                                          |
| Answers        | Plain buttons with number keys 1 to 4. The picked answer keeps a light border when the owner comes back to it                                                                                                                                           |
| Arrows         | Back and forward circle buttons under the answers, with "N of 12" between them. Forward works only up to the furthest step reached. Left and right arrow keys do the same                                                                               |
| Mood           | From the "That was the dull part" step on, a colour layer fades in over 2.4 s and pulses (opacity 0.72 to 1, 7 s). Its hue follows the leading temperament, so it moves as the owner answers. The hue change eases over 2.4 s with `@property --mood-h` |
| Last screen    | The text moves to the left. A second grain layer in the look's accent colour fades in and drifts. The real To-dos screen rises in on the right in the new look                                                                                          |
| Reduced motion | No grain drift, no pulse, no caret blink, and the text shows at once                                                                                                                                                                                    |

## The steps

| #       | Kind      | Screen                                                        | Sets         |
| ------- | --------- | ------------------------------------------------------------- | ------------ |
| 0       | intro     | "Nobody lives here yet." Begin                                |              |
| 1       | folder    | Where should your notes live? Folder picker                   | `folder`     |
| 2       | interlude | "That was the dull part." Ask me. The mood layer starts       |              |
| 3 to 10 | quiz      | Eight questions about the owner (below)                       | temperament  |
| 11      | name      | Last one. What will you call your brain? (12 letters at most) | `brand.name` |
| 12      | final     | The result and the look                                       | `look`       |

Each quiz question has "Skip this one". A skipped question adds no points.

## The personality test

The owner never picks a colour, a shape or a font. They answer questions about themselves, like a personality test. Each answer adds points to one or two of eight temperaments. The temperament with the most points gives the look. A tie goes to the first in the table. With no points at all, the result is Night Owl.

| Id       | Temperament | Hue | Softness | Corners | Shapes   | Title font           |
| -------- | ----------- | --- | -------- | ------- | -------- | -------------------- |
| `owl`    | Night Owl   | 268 | 6        | 4       | today    | Hedvig Letters Serif |
| `lark`   | Early Bird  | 92  | 3        | 2       | polygons | Barlow Condensed     |
| `keeper` | Keeper      | 62  | 7        | 5       | today    | Fredoka              |
| `tinker` | Tinkerer    | 190 | 1        | 1       | polygons | Space Mono           |
| `dream`  | Daydreamer  | 350 | 9        | 5       | stars    | Fredoka              |
| `plan`   | Planner     | 245 | 0        | 0       | polygons | Barlow Condensed     |
| `roam`   | Wanderer    | 145 | 5        | 3       | stars    | Hedvig Letters Serif |
| `spark`  | Spark       | 28  | 2        | 2       | stars    | Space Mono           |

Softness is the step 0 to 10, corners the step 0 to 5. Accent chroma is 1.3 and the grey tint takes the accent hue.

| #   | Question                                               | 1                                            | 2                                        | 3                                                    | 4                                          |
| --- | ------------------------------------------------------ | -------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- | ------------------------------------------ |
| 5   | It is late and the house is quiet. What are you doing? | Reading one more chapter: owl 2              | Asleep, hours ago: lark 2                | Taking the toaster apart: tinker 2                   | Writing tomorrow's list: plan 2            |
| 6   | A friend asks you to plan a day out. You...            | Book every stop, with times: plan 2          | Pick a direction and walk: roam 2        | Find the strangest museum in town: dream 1, keeper 1 | Say yes, then decide on the way: spark 2   |
| 7   | You find a box of old notes. What do you do?           | Read every one, slowly: owl 1, keeper 1      | Keep the box. It is perfect: keeper 2    | Throw most of it out: lark 1, spark 1                | Turn the best ones into a collage: dream 2 |
| 8   | What is in your coat pocket right now?                 | A stone from a walk: roam 2                  | Keys, and only keys: plan 1, tinker 1    | Receipts from last month: keeper 2                   | A sweet you forgot about: dream 1, lark 1  |
| 9   | Someone hands you a map with no names on it.           | You fill in the names yourself: dream 2      | You find north and start walking: roam 2 | You fold it neatly and keep it: keeper 1, plan 1     | You ask who drew it: owl 1, tinker 1       |
| 10  | Whose handwriting do you read without trying?          | A librarian's index cards: owl 1, plan 1     | A friend's postcard: roam 1, dream 1     | A recipe card with a stain on it: keeper 2           | Your own, just about: spark 1, tinker 1    |
| 11  | It is raining on your day off. You...                  | Stay in and bake something: keeper 1, lark 1 | Go out anyway: roam 1, spark 1           | Fix the thing that broke months ago: tinker 2        | Watch the rain and do nothing: owl 2       |
| 12  | Someone asks you a hard question. You...               | Answer at once: spark 2                      | Think about it for a day: owl 1, plan 1  | Draw it out on paper: tinker 1, dream 1              | Ask a better question back: roam 1, lark 1 |

Each temperament can reach 6 points or more, so each one can win. Keep the points as data (`setup/quiz.ts`), not in the page code, so a later change is one file. Store the answers per step and add the points up again on each change. So Back and a new answer give the right result.

## The last screen

- "This is <name>." types out. Under it, the temperament's line, with the name in it. For example: "Ottilie is awake when the house is quiet. It keeps the thoughts that turn up late, and gives them time." The eight lines are in the mock (`TYPES`).
- "<name> is a **Night Owl** brain."
- "Its look" and a look name from the accent hue, from the table below. "Another name" gives the next name for the same hue. The name follows the colour dial.
- "Open <name>" sends the answers and opens the app.
- "Change it myself" opens the dials in two columns: colour (hue), shape softness (0 to 10), corners (0 to 5), shapes (Stones, Keys, Burrs), title font (Librarian, Till receipt, Fridge letters, Car manual), light or dark (Follow this device, Light, Dark) and the name. The real To-dos screen changes as each dial moves.

Look names by accent hue (OKLCH). The rule: a food or drink most people know or can picture, often from another country, named for its colour. One fun word is good (Ube, Yuzu, Matcha). A made-up word or a dish name only a few people know is not (Halaya, Posset, Kulfi).

| Hue below | Names                                                                         |
| --------- | ----------------------------------------------------------------------------- |
| 20        | Raspberry Ripple, Strawberry Mochi, Rose Lemonade, Pink Peppercorn            |
| 45        | Blood Orange Soda, Pomegranate Punch, Smoked Paprika, Cherry Cola             |
| 75        | Tangerine Dream, Honey Butter Oats, Apricot Jam, Saffron Rice, Dulce de Leche |
| 105       | Yuzu Sorbet, Lemon Meringue, Banana Bread, Turmeric Latte                     |
| 135       | Pistachio Gelato, Key Lime Pie, Olive Oil Cake, Green Apple                   |
| 165       | Matcha Latte, Pandan Cake, Mint Tea, Cucumber Soda                            |
| 200       | Mint Chip, Spearmint Gum, Sea Salt Taffy, Peppermint Cream                    |
| 235       | Butterfly Pea Tea, Blue Raspberry, Blue Slushie, Blue Curaçao                 |
| 265       | Blueberry Pie, Blueberry Muffin, Blue Corn Chips, Blackcurrant Jam            |
| 300       | Ube Ice Cream, Taro Bubble Tea, Lavender Shortbread, Grape Soda               |
| 335       | Plum Wine, Hibiscus Tea, Beetroot Latte, Black Cherry Soda                    |
| 360       | Guava Juice, Rhubarb Crumble, Dragon Fruit, Pink Lemonade                     |

## What the mock fakes

- The folder sheet. The real one is the system dialog through `POST /setup/pick-folder`.
- "Open <name>" does nothing. The real one posts the answers.
- The phone preview is `lab.html?view=screen`. The real one is `GET /setup/preview`, built from the app's parts with `lookVars` from `app/tokens/look.ts` (L4).
- The light or dark dial does not change the preview yet.
- Steps 2 and 3 still ask the old phone and local model questions. The real helper has no such steps, so its step numbers are two lower than the mock's.

## Build notes

- Build the page as a separate Vite entry, `app/setup/`, with React and CSS Modules on the design tokens, like the app. It must not ship in the phone app bundle.
- Reuse `lookVars` and the shape generator from `app/tokens/` (L3, L4). Do not copy them.
- Courier Prime loads only on this page.
- Tests: the scoring (each temperament can win, a tie goes to the first, no points gives Night Owl), the look name per hue bucket, Back and forward keep the answers, and the answers JSON passes the schema.
- Keyboard: every step works with Tab, Enter, number keys and arrow keys. The question area is `aria-live="polite"`.
- Words on screen use only the owner words. The screen never says theme, preset, token, quiz or score.
