# Setup for your devices

You need a Cloudflare account and a domain. The domain must be on your Cloudflare account.

The app on your devices is a Cloudflare Worker with a D1 inbox. It reaches the home server through a Cloudflare Tunnel. All of this is optional: the `brain` command, the daily job and `brain serve` work without it.

## The three commands

1. Run `ops/setup.sh` first (see the README). It makes the server token that step 2 needs.
2. Run `ops/phone.sh` on the home server. It gets your values and sets up Cloudflare. It never puts the app online.
3. Run `ops/go-live.sh` yourself. It puts the app online and is public. See "The home server" below.

Before step 2, get `cloudflared` (`brew install cloudflared`), `wrangler` (`npm i -g wrangler`) and `openssl` (`brew install openssl`). The script checks for them and prints the same commands.

## Your values live outside the engine

`ops/setup.sh` offers `ops/phone.sh` at the end. `ops/phone.sh` does these steps, and a second run changes nothing:

1. It checks for `cloudflared` and `wrangler`. When one is missing, it gives the command to get it (`brew install cloudflared`, `npm i -g wrangler`).
2. It runs `cloudflared tunnel login` and `wrangler login`, only when you are not logged in yet.
3. It asks for `APP_HOST` and `MAC_HOST`, only when they are not set. To skip the questions, give them: `APP_HOST=brain.example.com MAC_HOST=brain-home.example.com ops/phone.sh`.
4. It makes `SESSION_SECRET` and `RELAY_TOKEN` with `openssl rand -hex 32`, only when they are missing. It reads `SERVER_TOKEN` from the server token file (`<brain>/.config/token`). You never type a token.
5. It writes `<brain>/.config/web.env` and `<brain>/.config/relay.env` (or the files in `$BRAIN_CONFIG`), mode 600, and keeps every other key.
6. It asks the app password with a hidden prompt, only when the Worker does not have it yet. Without a terminal, it reads the password from stdin: `ops/phone.sh < password-file`.
7. It runs `wrangler d1 create brain_inbox` and saves the id as `D1_ID` in `web.env`, only when `D1_ID` is not set.
8. It adds the tables: `wrangler d1 execute brain_inbox --remote --file worker/schema.sql`. Each table uses `IF NOT EXISTS`, so this is safe on every run.
9. It sets the four Worker secrets with `wrangler secret put`, only the ones the Worker does not have yet (`wrangler secret list`). Each value goes on stdin, never on the command line.
10. It stops before the deploy and says: "Run ops/go-live.sh yourself to put the app online."

`ops/phone.sh --dry-run` shows what it would do and changes nothing.

`web.env` holds these keys. The engine never holds them.

| Key              | What it is                                                                |
| ---------------- | ------------------------------------------------------------------------- |
| `APP_HOST`       | The name your devices open, for example `brain.example.com`               |
| `MAC_HOST`       | The tunnel name for the home server, for example `brain-home.example.com` |
| `SESSION_SECRET` | The secret that signs the app session. `ops/phone.sh` makes it            |
| `D1_ID`          | The id of the D1 database `brain_inbox`. `ops/phone.sh` makes it          |

`worker/write-config.sh` turns `worker/wrangler.example.toml` into `worker/wrangler.toml` (gitignored) from these values. `npm run worker:dev` and `npm run deploy` run it first.

## Worker secrets

`ops/phone.sh` sets the four Worker secrets: `RELAY_TOKEN`, `SERVER_TOKEN`, `SESSION_SECRET` and `PASSWORD`. To change one later, run `npx wrangler secret put <NAME>` in `worker`. For `wrangler dev`, put them in `worker/.dev.vars` (gitignored).

## Local development

1. Copy `worker/.dev.vars.example` to `worker/.dev.vars`. Keep its made-up values. Never put a real token or a real server address in this file.
2. Make a test brain: copy `starter/` to a new folder outside your real brain.
3. Start a test server on it: write `local-test-server-token` to a file, then run `BRAIN_HOME=<test folder> BRAIN_TOKEN_FILE=<file> node engine/bin/brain.ts serve --foreground --port 8799`.
4. Run `npm run worker:dev` and unlock with `local-test-password`.

`NO_PASSWORD` turns the lock screen off. The Worker obeys it only for a request to `localhost`, `127.0.0.1` or `[::1]`. Do not set it in the example file.

## Calendar plugin (optional)

The calendar plugin lets the Worker serve your to-dos with a due date, and your events, as a calendar feed. Each one shows as an all-day entry.

1. Run `ops/setup.sh` and say yes to "Turn on the calendar?". It makes the secret, saves it as `CAL_TOKEN` in `<brain>/.config/web.env` and sets the Worker secret. You copy no secret. When the app on your devices is not set up yet, `ops/phone.sh` sets the Worker secret later.
2. Run `ops/go-live.sh` yourself.
3. In the app, open Settings and copy the calendar "Feed URL".
4. In Google Calendar, open Other calendars, then From URL. Paste the address.

`ops/setup.sh` asks only while `CAL_TOKEN` is not set, and it never replaces one.

The calendar plugin is on when `CAL_TOKEN` is in web.env, until you turn it off in Settings. When it is off, the feed answers not found.

Anyone with the URL can read your to-do titles. Keep it private. To turn it off, change or delete `CAL_TOKEN`. Google checks the feed only every few hours, and the home server must be on when it does. The feed is read only: marking an entry done in Google does not change your brain.

## Home helper (optional)

The home helper runs jobs on a local model on your home server, so the work stays on your own hardware. Nothing needs it. Without it, the app says "It waits for a helper".

The helper works with any model server that speaks the OpenAI chat format (`POST /v1/chat/completions`). Examples: llama.cpp, LM Studio, Ollama, vLLM, MLX, or your own server. The brain has no code for one brand.

1. Start your model server on the home server.
2. Run `ops/setup.sh --helper`. It asks for the address, the model name and a token, and does nothing else. Press Enter at the token if your model server needs none. The token does not show as you type.

Setup writes these lines in `<brain>/.config/env`. You can also write them by hand. The helper sends the token as `Authorization: Bearer <token>`.

```
BRAIN_HELPER_URL=http://127.0.0.1:8080
BRAIN_HELPER_MODEL=<the model name your server knows>
BRAIN_HELPER_TOKEN=<your token>
```

To change the address, the model or the token, run `ops/setup.sh --helper` again. Enter keeps what you have. A change works with no restart.

### A different model for one job

One model is enough. If your model server holds more than one, you can keep a small model loaded for quick jobs and use a large one for the hard jobs. Add a line for each job that needs its own model. A job with no line uses `BRAIN_HELPER_MODEL`. All models use the same address and token.

| Line                                | Job                                                    | Good fit |
| ----------------------------------- | ------------------------------------------------------ | -------- |
| `BRAIN_HELPER_MODEL_SPLIT`          | Sort a journal entry or file into to-dos and notes     | Large    |
| `BRAIN_HELPER_MODEL_ENRICH`         | Add what a file says to the notes it names             | Large    |
| `BRAIN_HELPER_MODEL_INTAKE_SUMMARY` | Read one intake answer                                 | Large    |
| `BRAIN_HELPER_MODEL_QUESTIONS`      | Write questions about a file                           | Large    |
| `BRAIN_HELPER_MODEL_PULL`           | Read a link from an outside tool                       | Small    |
| `BRAIN_HELPER_MODEL_ASK_ANSWER`     | Answer a question in Find, or say how a subject changed | Small    |

### When it does not work

| The app says                                    | Do this                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| The helper is not running on your home server.  | Start your model server. Waiting jobs start again within a minute.          |
| The helper is busy, or its model is not loaded. | Wait. Jobs try again each minute. If it stays, look at your model server.   |
| The helper needs a valid token.                 | Run `ops/setup.sh --helper` and give a new token. Then tap Try again.       |
| The helper does not know the model name.        | Run `ops/setup.sh --helper` and give the right name. Then tap Try again.    |
| The helper took too long to answer.             | Tap Try again. The model was loading, or another program used it.           |

### What the helper sends

The helper sends `model`, `messages`, `max_tokens`, `temperature`, `stream: false`, `reasoning_effort: "none"` and a JSON schema in `response_format`. The prompt shows the model an example of the answer shape. A server that answers 400 to `response_format` gets the same request with no `response_format`. The helper checks every answer against the schema and tries once more when it does not fit. Your model server decides when it loads and unloads the model.

An example setup is in [docs/design/local-models.md](design/local-models.md).

To turn it off, run `ops/setup.sh --helper` and answer `off`, or delete the `BRAIN_HELPER_URL` line. The helper stays off when the address is not on the home server itself, such as `127.0.0.1` or `localhost`. `brain check` says so.

## The home server

1. `<brain>/.config/relay.env` holds `RELAY_URL=https://<APP_HOST>` and `RELAY_TOKEN=<the same token>`. `ops/phone.sh` writes it. With it, `ops/setup.sh` loads the 5-minute pull job.
2. `ops/phone.sh` checks `cloudflared` and logs it in.
3. Run `ops/go-live.sh` yourself. It makes the tunnel, points `MAC_HOST` at it, writes `cloudflared.yml` in its config folder, builds the app, deploys the Worker and re-runs `ops/setup.sh`.

A deploy is public. Agents never run `go-live.sh` or `npm run deploy`.
