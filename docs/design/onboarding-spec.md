# Spec: the first setup

The mocks S1, H1 and G1 are the spec for the look and the texts: "Approved/Onboarding" in Storybook, `app/src/mocks/onboarding.stories.tsx`. The owner approved them on 2026-12-26. This file holds what the mocks cannot show. Steps: W11a to W13b in [track W](../roadmap/no-domain.md). The way online is in [no-domain-spec.md](no-domain-spec.md).

| Mock | Story                     | What it shows                                                           | Steps            |
| ---- | ------------------------- | ----------------------------------------------------------------------- | ---------------- |
| S1   | `S1Onboarding`            | The first setup: welcome, link an agent, first intake, link a device    | W13a, W13b, W11f |
| H1   | `H1WhoProcessesYourBrain` | Linked agent: a local model, Claude, another AI app, and each problem   | W12a to W12c, M5 |
| G1   | `G1LinkADevice`           | Link a device: sign in, the connection, the address, online, the device | W11a to W11f, M5 |

## What is there today

- **Built:** the parts `Stepper`, `WizardStep` and `HomeScene` with all its drawings. `/mcp` on the home server with the agent token. Routes that make and delete that token. `helperConfig()`, which reads the helper lines again on each call, so a change needs no restart.
- **In Terminal only:** the helper lines (`ops/setup.sh --helper`), the Cloudflare setup (`ops/phone.sh`) and the deploy (`ops/go-live.sh`).
- **Not there:** a first setup in the app, a search for a model server, a record of the linked agent, a sign that Claude called, and any route for Cloudflare.

## Rules for each step

- **Only on the home server.** The app knows it by the `brain-local` mark (`app/src/main.ts`). A route of this spec that changes a thing gets `local: true` in `routes/table.ts`. The server then answers 403 "Do this on your home server" unless `isLocalApp()` is true. The Worker sends the server token and not that cookie, so no other device gets in. The first step to land adds this mark.
- These routes are not agent tools (`mcp: false`).
- **One agent token.** A new token stops the old one at once. Hex sends with the same token, so its line must be copied again (step Y5b shows this).
- Words go to a new `app/src/content/setup.ts`.

## Link an agent (H1)

### Find and check a model (step W12a, engine only)

- `GET /api/models` asks `/v1/models` at the usual addresses on this computer: Ollama (port 11434), LM Studio (1234), llama.cpp (8080), and the address that is set now. Each one gets 1 second. The answer is a list of `{ name, from, url }`. A server that asks for a token does not show, but the one that is set now does. Its owner uses `ops/setup.sh --helper`.
- `PUT /api/agent` with `{ kind: "local", url, model }` first sends one short chat through `helper/runner.ts`, with the limit of `WARM_MS`, because a model can take a minute to load. Only a good answer writes `BRAIN_HELPER_URL` and `BRAIN_HELPER_MODEL`, as `save_helper` in `ops/scripts/setup-helper.sh` does. A bad answer changes nothing and gives the reason of `HelperError`.
- A new address takes away the old token line and the lines for one job (`BRAIN_HELPER_MODEL_<KIND>`), because they name models of the old server. An address that is not on this computer gives 400.
- Done when: engine tests with fake servers cover two servers, none, a slow one, one that asks for a token, a good check, each bad check with the config file unchanged, mode 600, and 403 for the agent token and for a call from the Worker.

### The linked agent and Claude (step W12b, engine only)

- `GET /api/agent` gives `{ kind, name, has_token, last_call }` to each device of the owner. `kind` is `local`, `claude`, `other` or `none`. For `local`, the name is the model from the helper lines. For the other two, `<brain>/.config/agent.json` keeps the kind.
- `PUT /api/agent` with `claude` or `other` turns the helper off, as `off` in `ops/setup.sh --helper` does. The model name stays. A change to a local model keeps the agent token, because Hex uses it.
- `last_call` is the time of the last good call to `/mcp`. It lives in memory. "Check the link" waits for a call that is newer than the page, for at most 2 minutes. Only then is Claude linked.
- **Claude's desktop app does not take an address on this computer.** It connects to an address that you paste from Anthropic's cloud ([Claude help](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)). A local server needs a desktop extension, a `.mcpb` file ([Claude docs](https://claude.com/docs/connectors/building/mcpb)). Claude's app has Node in it, so the owner installs nothing else.
- So the engine gives a file `brain.mcpb`. It holds a manifest and one small script that passes each message to `/mcp`. The manifest asks for two values, `Address` and `Token` (`sensitive`), so the owner pastes both lines of the mock there. `GET /api/agent/claude-file` (`local: true`) packs it, with the name of the brain. It is a zip file with no compression, so it needs no new package. It never goes to the Worker and holds no token.
- Done when: engine tests cover each kind, a change from local to Claude and back, a call that sets `last_call`, a call with a bad token that does not, and the script against a real `/mcp` on a test port: a list of tools, a call and a stopped server. The owner opens the file in Claude's desktop app once.

### The pages (step W12c)

- `intake-runner-*.tsx` becomes `app/src/screens/setup/agent/`. The page address is `/setup/agent`. A row "Linked agent" on the Home server page of Settings opens it. The file route answers JSON with the file in base64, so the page decodes it to save the file.
- The search runs again each time the page opens. "Set up a local model" ends with the same search.
- The Claude page has the row "File for Claude", which downloads `brain.mcpb`, above the two lines. It came into the mock after the owner's yes, because Claude's desktop app does not take a local address.
- If there is an agent token already, the page cannot show it again. It shows "The token shows only when you make it." and "Make a new token", as the Settings mock C1 does.
- "ChatGPT, Gemini, Grok or another app" saves the kind `other`, and the page says that it links later. M5 builds the page with its address and token.
- "The model did not answer" also covers a check that is too slow and a model that is gone.
- Done when: tests cover a model found, two models, none, the setup steps and a new search, a model that does not answer and then does, Claude linked, Claude with no call, a token that is there already, another app, Skip, and back from each page.

### Linked agent in Settings (step W12d)

- The page "Linked agent" and "Address and token" of the mock C1 ([settings-spec.md](settings-spec.md)). The list shows the models from `GET /api/models`. A pick does the check of W12a, with the busy and problem texts of H1. With no agent yet, the row opens the pages of W12c.
- On another device, the row shows the name only. It opens nothing.
- "Needs you" shows "Link an agent" on the home server only.
- Done when: tests cover a pick, a pick that fails (the old agent stays), Claude with its question, a new token, AI off (U2g), and the row on another device.

## Link a device (G1)

### The sign-in and the run (step W11a, engine only)

- New folder `engine/src/online/`. One file, `<brain>/.config/online.json` (mode 600), keeps how far the setup is: the step, each part with its state, the problem, the account, the Brain URL and the address. It never holds a password or a token.
- `GET /api/online` gives it. `POST /api/online/sign-in` starts the sign-in. The app asks for the state each second while a run works. One run works at a time, and a second start gives the same run. After a restart of `brain serve`, a part that was working counts as failed, with "Try again".
- The sign-in runs `wrangler login` from the packages of the engine. It opens the browser on the home server. It waits 5 minutes. If `wrangler whoami --json` says that the owner is signed in, it goes on at once. Never use `cloudflared tunnel login`: it asks for a domain.
- With no network it gives `offline`, else `failed`. With more than one Cloudflare account, it uses `CF_ACCOUNT_ID` from `web.env`. If that is not set, it stops and says so.
- All calls to `wrangler`, `cloudflared`, `launchctl` and `npm` go through one object, as `Outside` in `src/update/outside.ts` does, so tests use fakes. No test calls Cloudflare.
- **The owner's button press is the deploy.** The routes that change Cloudflare refuse when `brain serve` runs under an AI agent, by the check of `refuse-under-agent.mjs`. An agent never calls them.
- Done when: engine tests cover a first sign-in, one that is there already, a closed browser page, no network, two accounts, a second start, a restart in the middle, and the refusals: agent token, Worker, and under an agent.

### Set up the connection (step W11b, engine only)

`POST /api/online/prepare` does the four parts of the mock. Each part looks first, so a second run makes nothing twice.

| Part in the mock               | What it does                                                                                                                       |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Make a private line            | `wrangler tunnel create brain`, if there is none. No DNS name                                                                      |
| Connect the line to your brain | `wrangler vpc service create brain-home` to `127.0.0.1` and the port of `brain serve`. Keeps `VPC_SERVICE_ID` in `web.env`         |
| Make an Inbox for new changes  | The D1 database and its tables, as `make_d1`, `apply_schema` and `add_from_column` in `ops/phone.sh` do                            |
| Save the keys                  | Makes `SESSION_SECRET` and `RELAY_TOKEN` if they are missing, and sets them and `SERVER_TOKEN` on the Worker. Not the app password |

- W1 checks first that one `wrangler` sign-in has the rights for all four.
- Done when: engine tests cover a full run, a failure at each part and a new try that starts there, a second full run, and a tunnel `brain` that is there already.

### The address, the password and online (step W11c, engine only)

- **Brain URL** is the name of the owner's Cloudflare account in the free address: `brain.<Brain URL>.workers.dev`. The Worker is always called `brain`. The first part of the address does not change.
- If the account has such a name already, the field shows it and the owner cannot change it here. Reason: the name is shared by every Worker in that account. If the account has none, the engine makes it at "Put your brain online" ([Cloudflare API](https://developers.cloudflare.com/api/workers/subdomains/methods/update/)). A name that is taken gives an error under the field.
- "Use your own domain" keeps `APP_HOST`. The free address works too. `MAC_HOST` is never asked.
- `POST /api/online/publish` takes the Brain URL, the domain and the password. Its four parts:

  | Part in the mock           | What it does                                                                                                                                                               |
  | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Build the app              | `npm run build`                                                                                                                                                            |
  | Send the app to Cloudflare | Sets the Worker secret `PASSWORD`, writes `wrangler.toml` with `worker/write-config.sh`, then `wrangler deploy`                                                            |
  | Save the address           | Writes `RELAY_URL` and the address, and starts the pull job                                                                                                                |
  | Open the private line      | Starts the job `com.brain.tunnel` with the token of the tunnel, from a file in `<brain>/.config/` (mode 600). Then checks that the Worker reaches `brain serve` through it |

- **The password comes after "Save the keys"**, so it goes to the Worker here, from memory to the input of `wrangler`. It is never in a file, a log or `online.json`. If the owner leaves before this run, or `brain serve` restarts, the page asks for it again.
- A new brain goes online with `PAIRING` on, so the app needs the pages of W8a first. `write-config.sh` gets a line for it, from `web.env`. For a brain that is online already, the value stays as it is.
- The last check needs a new Worker route `GET /relay/home`, with the relay token. It asks `/api/health` of the home server.
- Done when: engine and Worker tests cover a free address, a name that is there already, a name that is taken, an own domain, a failure at each part and a new try, a password that is in no file and no log, and the private line that does not open.

### The pages (step W11d)

- `go-online-*.tsx` becomes `app/src/screens/setup/device/`, at `/setup/device`. It covers the first page, the sign-in, the connection, the address, "Put your brain online" and each problem page.
- The state comes from `GET /api/online`, never from the page. So a reload shows the same step.
- "Finish later" closes the page. The run that works goes on. The next open shows "Finish linking your device" with what is true now, and "Next" goes to the step that is left. The Brain URL is still there, the password is not.
- The words for each problem are in the mock (`PREPARE`, `PUBLISH`, `SIGN_IN_PROBLEMS`). The engine sends the id of the part, not a text.
- Done when: tests cover the full way, each problem page, "Try again", "Finish later" and "Next" from each step, a reload in a run, two passwords that are not the same, and a name that is taken.

### Devices on the home server (step W11e, engine and Worker)

The home server has no device key, so it cannot ask the Worker for the devices today. But the last page of G1 sends the owner to Settings, Devices.

- The Worker gets `GET /relay/devices`, `PATCH` and `DELETE /relay/devices/<id>`, with the relay token. `POST /api/pair/code` takes that token today.
- `brain serve` answers `/api/devices`, `/api/devices/<id>`, `/api/pair/code` and `/api/pair/claims` for the app on the home server, and passes each call to the Worker with `RELAY_URL` and `RELAY_TOKEN`. So the code part (W5b) and the Devices pages (W5c) work there with no change.
- When the brain is not online, the routes give 409, and the row "Devices" does not show.
- Done when: Worker and engine tests cover each route, a wrong relay token, a brain that is not online, a Worker that does not answer, and 403 for the agent token.

### Link the first device (step W11f)

- The code part of W5b, the last page, and the row "Link a device" under Home server in Settings. If U2e is not built, the row goes in the Settings of today.
- The page asks `GET /api/devices` every 3 seconds. A new row with a name means "linked". "Skip" goes on with no device.
- After that, the row shows the address and opens nothing. More devices are in Settings, Devices.
- The row and "Needs you" show on the home server only.
- This step adds the part "Link a device" to the first setup.
- Done when: tests cover a device that links, Skip, a code that renews, the row in its three states (not set up, not finished, the address), and the first setup from start to end. The owner links a real phone. Then delete the G1 story, but keep each file that S1 or M5 needs.

## Another AI app (step M5)

- The page "Link your AI app": the address, the token and the notes of the mock. It shows at the end of "Link a device" when the linked agent is `other`, and in Linked agent when the brain is online.
- **The address** is `https://<app address>/mcp`, behind the agent token, as W1 and W6 find. If `MCP_HOST` is set in `web.env`, it is `https://<MCP_HOST>/mcp`, and only then the line about the email shows.
- **The email.** The sign-in of `wrangler` has no rights for Cloudflare Access. So the app never makes that guard, and no page asks for an email. `ops/door-access.sh` makes it, with `OUTSIDE_EMAIL`.
- "Claude has the token" shows when a token is there already. "Make a new token" says that the old one stopped.
- Which apps work is what M4 finds. An app that fails M4 is not named on the page.
- Done when: tests cover a free address, a door with its own name, a token that is there, a new token, and the link that is checked with `last_call`.

## The first setup (S1)

### The flow (step W13a)

- The address is `/setup`. `OnboardingFlow`, the welcome and the last page become `app/src/screens/setup/`. The part "Linked agent" is that of W12c.
- **When it opens.** `ops/setup.sh` writes `"setup": { "state": "open" }` in `.brain/settings.json` when it makes a new brain. The app on the home server then opens `/setup` first. A brain with no such value never sees it, so nothing changes for an owner of today.
- `GET` and `PUT /api/setup` read and write that value: `open` or `done`, and the parts that the owner skipped. If a part is done comes from the brain: a linked agent, a saved intake answer, an address.
- An owner who comes back starts at the first part that is not done and not skipped. The last page shows each part, and a tap opens one that is not done. "Open <name>" sets `done` and goes to To-dos.
- The row of steps shows only the parts that are built. So W13a can land before the intake and the devices.
- The name of the brain comes from `me/look.json`. With no name, it is "Brain".
- Done when: engine and app tests cover a new brain, an old brain, a skip, a return to each part, a reload, the last page with all and with some parts done, and another device, where `/setup` goes to To-dos.

### The first intake (step W13b)

- The part "Intake" uses the real intake pages of J1 (`screens/intake/`, steps N6b3 and N6b5) inside the flow. It works with no agent, because the questions are saved text.
- The pick "work" or "life" sends the track (`POST /api/intake/track`, step N6b2). After 3 answers it stops once and offers to go on. An intake with no answer goes to the next part.
- **With Claude,** the page gives the line "Start my intake" to copy. "Check for an answer" waits for a new line in `GET /api/intake/answers` (step N8a). Claude has the intake tools of today. The better ones are in [intake-mcp-spec.md](intake-mcp-spec.md).
- With a local model, the answers go to Inbox as they do today (`intake_summary`). The other agents show "An agent can read your answers later".
- Done when: tests cover both tracks, the stop after 3 answers, no answer, each kind of agent on the last page, Claude with and without an answer, and Skip. After W11f, delete the S1 and H1 stories and each mock file that nothing imports.
