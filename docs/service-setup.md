# Run the jobs with your own service manager

You do not need this page for a normal setup. `ops/setup.sh` uses launchd, which is part of macOS.

Use this page in two cases:

- You want one tool, such as Pitchfork, to run all your services.
- You want the home server to be a computer that is not local, such as a rented Linux server.

You write one small script. The engine calls your script and does not know which tool is behind it.

## The jobs

| Job      | Command                                       | When                         | Needed                      |
| -------- | --------------------------------------------- | ---------------------------- | --------------------------- |
| `serve`  | `node engine/bin/brain.ts serve --foreground` | Always on                    | Yes                         |
| `tunnel` | `cloudflared tunnel --config <file> run brain` | Always on                    | Only for your other devices |
| `pull`   | `node engine/bin/brain.ts pull`               | Every 5 minutes              | Only for your other devices |
| `daily`  | `bash ops/daily.sh`                           | Every day, for example 07:00 | Yes                         |

`<file>` is `<brain>/.config/cloudflared.yml`. The files in `ops/launchd/` show the exact arguments.

Give each job these settings:

- Full paths for Node, the engine and `cloudflared`.
- For a release, use `<base>/current/engine/bin/brain.ts` and `<base>/current/ops/daily.sh`. `<base>` is the folder that holds `current` and `releases`. Never use `<base>/releases/<version>/`: it starts the old version again after an update.
- `BRAIN_HOME`: the full path of your brain folder.
- `PATH`: the folders of Node and git, then `/usr/bin:/bin`.
- `BRAIN_BACKGROUND=1`, for `serve` only. It tells the server that it is the background one.
- A restart after a crash, for `serve` and `tunnel`.
- 30 seconds or more to stop, so the server can finish a write.

The health address is `http://127.0.0.1:8787/api/health`.

The `daily` job saves your notes to git. Keep it in launchd if your tool does not run a missed job later.

## The script

The engine calls the script with one of these commands:

| Call            | What the script must do                                                        |
| --------------- | ------------------------------------------------------------------------------ |
| `jobs`          | Print the name of each job that it runs. A job that is not listed uses launchd |
| `state <job>`   | Print `running`, `waiting` or `off`                                            |
| `start <job>`   | Turn the job on, also after a restart of the computer                          |
| `stop <job>`    | Stop the job and keep it off, also after a restart of the computer             |

- `waiting` is for a scheduled job between two runs.
- `stop` for a job that is already off must succeed.
- `start` for a job that is already on must succeed and change nothing. The engine calls `start` when it does not know the state.
- Exit with 0 only when the command worked.
- When the state is not known, exit with 1. Never print `off` as a guess. `brain kill` uses this answer to tell you that access is off.

Start from this script:

```sh
#!/bin/sh
case "$1" in
  jobs) echo "serve tunnel pull daily" ;;
  state) echo "Print the state of $2 here" >&2; exit 1 ;;
  start) echo "Start $2 here" >&2; exit 1 ;;
  stop) echo "Stop $2 here" >&2; exit 1 ;;
  *) exit 1 ;;
esac
```

These are the usual commands behind it:

| Tool      | Start                                  | Stop                                    | State                       |
| --------- | -------------------------------------- | --------------------------------------- | --------------------------- |
| Pitchfork | `pitchfork enable`, `pitchfork start`  | `pitchfork disable`, `pitchfork stop`   | `pitchfork list --json`     |
| systemd   | `systemctl --user enable --now <unit>` | `systemctl --user disable --now <unit>` | `systemctl --user is-active` |

With systemd, `pull` and `daily` are timers.

## Turn it on

1. Add the jobs to your tool. Do not start them yet.
2. Save the script outside this repo. Make it executable with `chmod +x`.
3. Add this line to `<brain>/.config/env`: `BRAIN_JOB_CONTROL=/full/path/to/your-script.sh`
4. Run `ops/setup.sh`. It turns off the launchd copy of each job in your list, and starts the job with your script.
5. Run `brain doctor`. Each job must show as set.
6. Run `brain kill`. Check that the health address does not answer.
7. Run `brain serve`. Check that the health address answers again.

To go back, remove the line from `<brain>/.config/env`. Stop the jobs in your tool. Then run `launchctl enable gui/$(id -u)/com.brain.<job>` for each job, and `ops/setup.sh`.

## A server that is not local

The scripts are tested on macOS only. Expect to fix small things on Linux. `brain update` needs launchd, so on Linux use `git pull` and then `ops/setup.sh --update`.

Know this first:

- Your notes are plain files on that server. The company that owns the server can read them.
- The server opens the app with no password for a request from the same computer. Use a server that no other person can log in to.
- Do not open port 8787 to the internet. `brain serve` listens on `127.0.0.1` only, and your devices reach it through the tunnel.
- Use one home server at a time. Two servers take adds from the same inbox, so your notes split.

Steps:

1. Install Node, git and `cloudflared` on the server. Clone this repo.
2. On the old home server, run `brain kill`. Then stop its `pull` and `daily` jobs.
3. Copy your brain folder to the server over SSH, with its `.git` and `.config` folders. `.config` holds your keys, so never put it in a git remote.
4. Correct each path in `<brain>/.config/env` and `<brain>/.config/cloudflared.yml`. Copy the tunnel credentials file that `cloudflared.yml` names.
5. Make the script list all four jobs, because there is no launchd on Linux.
6. Do the steps in "Turn it on".
7. Open the app on your phone and add a test to-do. Check that it arrives on the new server.
8. Keep the old brain folder until step 7 works.

To see the app of the server on your own computer, run `ssh -L 8787:127.0.0.1:8787 <server>` and open `http://127.0.0.1:8787/`.
