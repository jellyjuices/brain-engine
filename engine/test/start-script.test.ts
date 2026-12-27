import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const START = join(REPO, "..", "ops", "start.sh");
const JOBS = ["com.brain.awake.plist", "com.brain.daily.plist", "com.brain.serve.plist"];

const LAUNCHCTL = `case "$1" in
  print) [ -f "$FAKES/loaded/\${2##*/}" ] ;;
  bootstrap) name="\${3##*/}"; touch "$FAKES/loaded/\${name%.plist}" ;;
  bootout) rm "$FAKES/loaded/\${2##*/}" 2>/dev/null ;;
esac`;

const BREW = `for tool in "$@"; do
  case "$tool" in
    node) printf '#!/bin/sh\\nexec "%s" "$@"\\n' "$REAL_NODE" > "$HOMEBREW_PREFIX/bin/node" ;;
    cloudflared) printf '#!/bin/sh\\n' > "$HOMEBREW_PREFIX/bin/cloudflared" ;;
    *) continue ;;
  esac
  chmod +x "$HOMEBREW_PREFIX/bin/$tool"
done`;

const CURL = `case "$*" in
  *api/health*) exit 0 ;;
  *Homebrew/install*) [ ! -f "$FAKES/offline" ] || exit 6; echo 'mkdir -p "$HOMEBREW_PREFIX/bin" && cp "$FAKES/brew" "$HOMEBREW_PREFIX/bin/brew"' ;;
  *) exit 7 ;;
esac`;

function newComputer(t: TestContext) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "brain-start-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const [bin, home, prefix, log] = ["bin", "home", "homebrew", "calls.log"].map((name) => join(root, name));
  for (const dir of [bin, home, join(root, "loaded")]) mkdirSync(dir);
  const program = (path: string, body: string) => writeFileSync(path, `#!/bin/sh\necho "\${0##*/} $*" >> "$FAKES/calls.log"\n${body}\n`, { mode: 0o755 });
  program(join(root, "brew"), BREW);
  program(join(bin, "curl"), CURL);
  program(join(bin, "launchctl"), LAUNCHCTL);
  for (const name of ["npm", "open", "caffeinate"]) program(join(bin, name), "exit 0");
  const env = { PATH: `${bin}:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: home, FAKES: root, HOMEBREW_PREFIX: prefix, REAL_NODE: process.execPath };
  const run = (input: string, ...args: string[]) => {
    writeFileSync(log, "");
    const { status, stdout, stderr } = spawnSync("bash", [START, ...args], { env, input, encoding: "utf8" });
    return { status, out: stdout + stderr, calls: readFileSync(log, "utf8") };
  };
  return { root, home, run };
}

const filesIn = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((path) => [path, readFileSync(path, "base64")]);

test("start on a new computer installs Homebrew and the tools, keeps it awake and opens the app, and a second run changes nothing", (t) => {
  const { home, run } = newComputer(t);
  const first = run("y\n");
  assert.equal(first.status, 0, first.out);
  assert.match(first.calls, /Homebrew\/install[^\n]*\nbrew install node cloudflared\nnpm install[\s\S]*api\/health\nopen http:\/\/127\.0\.0\.1:8787\n$/);
  assert.equal(existsSync(join(home, "brain", "AGENTS.md")), true);
  const agents = join(home, "Library", "LaunchAgents");
  assert.deepEqual(readdirSync(agents).sort(), JOBS);
  assert.match(readFileSync(join(agents, JOBS[0]), "utf8"), /<string>\/usr\/bin\/caffeinate<\/string><string>-i<\/string>/);
  const before = filesIn(home);

  const second = run("");
  assert.equal(second.status, 0, second.out);
  assert.doesNotMatch(second.calls, /^brew|Homebrew|bootout|bootstrap/m);
  assert.deepEqual(filesIn(home), before);
});

const STOPS = [
  { name: "a no to the install", input: "n\n", offline: false, says: /Nothing was installed\. The brain needs: Homebrew, Node, cloudflared\. Run ops\/start\.sh again/ },
  { name: "no internet for Homebrew", input: "y\n", offline: true, says: /Homebrew could not be downloaded\. Check the internet connection\./ },
];

for (const row of STOPS) {
  test(`start stops with a plain line and sets nothing up after ${row.name}`, (t) => {
    const { root, home, run } = newComputer(t);
    writeFileSync(join(root, row.offline ? "offline" : "online"), "");
    const { status, out, calls } = run(row.input);
    assert.equal(status, 1);
    assert.match(out, row.says);
    assert.doesNotMatch(calls, /^(brew|npm|launchctl|open)/m);
    assert.deepEqual(readdirSync(home), []);
  });
}

test("a dry run of start on a new computer prints each step, asks for no key or outside tool, and changes nothing", (t) => {
  const { home, run } = newComputer(t);
  const { status, out, calls } = run("", "--dry-run");
  assert.equal(status, 0, out);
  assert.deepEqual(out.match(/(?<=would: )ask .*/g), ["ask to install: Homebrew, Node, cloudflared", "ask where your notes live [~/brain]"]);
  assert.match(out, /would: write .*com\.brain\.awake\.plist and load it[\s\S]*would: open http:\/\/127\.0\.0\.1:8787/);
  assert.equal(calls, "");
  assert.deepEqual(readdirSync(home), []);
});
