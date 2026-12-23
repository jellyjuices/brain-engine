import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const ROOT = join(REPO, "..");

const FAKES: Record<string, string> = {
  git: `echo "git $*" >> "$FAKE_LOG"
case "$*" in
  "rev-parse --abbrev-ref HEAD") echo "\${FAKE_BRANCH:-main}" ;;
  "status --porcelain") printf '%s' "\${FAKE_DIRTY:-}" ;;
  "remote get-url origin") echo "\${FAKE_REMOTE:-git@github.com:someone/their-fork.git}" ;;
  "rev-parse -q --verify refs/tags/"*) [ -n "\${FAKE_LOCAL_TAG:-}" ] ;;
  "rev-parse HEAD") echo abc123 ;;
  "ls-remote --exit-code --tags"*) exit "\${FAKE_TAG_EXIT:-2}" ;;
  "ls-remote origin refs/heads/main") printf '%s\\trefs/heads/main\\n' "\${FAKE_REMOTE_MAIN:-abc123}" ;;
  "archive "*) tar -cf - -C "$FAKE_TREE" . ;;
esac`,
  npm: `echo "npm $*" >> "$FAKE_LOG"
[ -z "\${FAKE_GATES_FAIL:-}" ] || exit 1
mkdir -p app/dist && echo "<html></html>" > app/dist/index.html`,
  gh: `echo "gh $*" >> "$FAKE_LOG"
shift 3
while [ $# -gt 0 ]; do [ -f "$1" ] && cp "$1" "$FAKE_ASSETS/"; shift; done`,
};

function sandbox(extra: NodeJS.ProcessEnv = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "brain ship-")));
  const [repo, tree, bin, assets, home] = ["repo", "tree", "bin", "assets", "home"].map((d) => join(root, d));
  for (const d of [repo, tree, bin, assets, home]) mkdirSync(d);
  for (const file of ["ops/release.sh", "ops/scripts/engine-dir.sh", "ops/scripts/refuse-under-agent.mjs", "ops/scripts/privacy-check.mjs", "engine/src/core/home.ts"])
    cpSync(join(ROOT, file), join(repo, file));
  writeFileSync(join(repo, "package.json"), JSON.stringify({ type: "module", version: "0.10.0" }));
  writeFileSync(join(tree, "package.json"), "{}");
  writeFileSync(join(root, "notes.md"), "Faster find.\n");
  writeFileSync(join(root, "words.txt"), "secretname\n");
  for (const [name, body] of Object.entries(FAKES)) writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  symlinkSync(process.execPath, join(bin, "node"));
  const log = join(root, "calls.log");
  const env: NodeJS.ProcessEnv = { HOME: home, PATH: `${bin}:/usr/bin:/bin`, FAKE_LOG: log, FAKE_TREE: tree, FAKE_ASSETS: assets, BRAIN_PRIVACY_WORDS: join(root, "words.txt"), ...extra };
  const run = (...args: string[]) => spawnSync("bash", [join(repo, "ops", "release.sh"), ...args], { cwd: root, env, encoding: "utf8" });
  const calls = () => (existsSync(log) ? readFileSync(log, "utf8") : "");
  return { root, tree, assets, run, calls };
}

test("a release packs the tracked files and the app, sums them and publishes the version", () => {
  const s = sandbox();
  const done = s.run("notes.md");
  assert.equal(done.status, 0, `${done.stdout}\n${done.stderr}`);
  assert.match(s.calls(), /npm run gates:full\nnpm run build\n/);
  assert.match(s.calls(), /gh release create v0\.10\.0 .* --repo someone\/their-fork --target abc123 --title 0\.10\.0 --notes-file .*notes\.md/);
  const tarball = join(s.assets, "brain-engine-0.10.0.tar.gz");
  const listed = spawnSync("tar", ["-tzf", tarball], { encoding: "utf8" }).stdout;
  for (const file of ["./package.json", "./release.json", "./app/dist/index.html"]) assert.ok(listed.includes(`${file}\n`), listed);
  assert.deepEqual(JSON.parse(readFileSync(join(s.assets, "release.json"), "utf8")), { version: "0.10.0", repo: "someone/their-fork" });
  assert.equal(spawnSync("shasum", ["-a", "256", "-c", "SHA256SUMS"], { cwd: s.assets }).status, 0);
});

const REFUSED: [string, NodeJS.ProcessEnv, RegExp][] = [
  ["another branch", { FAKE_BRANCH: "staging" }, /main branch only/],
  ["changes not committed", { FAKE_DIRTY: " M a.ts" }, /not committed/],
  ["a tag here", { FAKE_LOCAL_TAG: "1" }, /tag v0\.10\.0 already exists/],
  ["a tag on the remote", { FAKE_TAG_EXIT: "0" }, /already exists on the remote/],
  ["a remote that does not answer", { FAKE_TAG_EXIT: "128" }, /Could not ask the remote/],
  ["a main that is not pushed", { FAKE_REMOTE_MAIN: "def456" }, /not the same as main here/],
  ["a remote that is not GitHub", { FAKE_REMOTE: "git@example.com:a/b.git" }, /not a GitHub repository/],
  ["a failed gate", { FAKE_GATES_FAIL: "1" }, /^$/],
];

for (const [name, env, message] of REFUSED)
  test(`no release with ${name}`, () => {
    const s = sandbox(env);
    const done = s.run("notes.md");
    assert.notEqual(done.status, 0);
    assert.match(done.stderr, message);
    assert.doesNotMatch(s.calls(), /^gh /m);
  });

test("no release under an agent, or with no notes", () => {
  const agent = sandbox({ CLAUDECODE: "1" });
  assert.match(agent.run("notes.md").stderr, /AI helper/);
  assert.equal(agent.calls(), "");
  const bare = sandbox();
  assert.match(bare.run().stderr, /Use: ops\/release\.sh <notes file>/);
  assert.equal(bare.calls(), "");
});

test("no release with a private file or a private word in it", () => {
  const file = sandbox();
  writeFileSync(join(file.tree, "web.env"), "APP_HOST=brain.example.com\n");
  assert.match(file.run("notes.md").stderr, /private files: \.\/web\.env/);
  const word = sandbox();
  writeFileSync(join(word.tree, "page.md"), "Ask secretname.\n");
  assert.match(word.run("notes.md").stderr, /page\.md:1: private word/);
  for (const s of [file, word]) assert.doesNotMatch(s.calls(), /^gh /m);
});
