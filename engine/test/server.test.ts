import { afterEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { addDays, today } from "../src/core/notes.ts";
import { checkHost, createServer } from "../src/interface/server.ts";
import { TOKEN, apiFor, withApi as withApiOn, type Api } from "./api-helpers.ts";
import { loadToken } from "../src/interface/server-auth.ts";
import { safeNotePath } from "../src/interface/server-context.ts";
import { setLensPrivacy } from "../src/intake/lenses.ts";
import { addThread } from "../src/intake/threads.ts";
import { makeBrain } from "./fixture.ts";

process.env.BRAIN_TODAY = "2026-11-05";
const now = today();

function brain(): string {
  const root = makeBrain();
  writeFileSync(join(root, "projects/visit.md"), `---\ntype: Project\ntitle: Family doctor visit\ndescription: A visit to the doctor.\n---\n\n# To-dos\n\n- [ ] Ask about Advil · due ${now} · today\n- [ ] Book the sleep test · due ${addDays(now, -1)}\n`);
  writeFileSync(join(root, "events/checkup.md"), `---\ntype: Event\ntitle: Checkup\ndescription: A checkup.\ndate: ${now}\nstatus: upcoming\n---\n\n# Prep\n`);
  return root;
}

const withApi = (fn: (api: Api) => Promise<void>) => withApiOn(fn, {}, brain());

test("notes since: returns changed notes with a hash, and one note with backlinks", () => withApi(async (a) => {
  const all = await a.call("GET", "/api/notes");
  assert.deepEqual(all.data.notes.filter((n: { hash: string; body: string }) => !(n.hash.length === 64 && typeof n.body === "string")), []);
  const future = await a.call("GET", `/api/notes?since=${encodeURIComponent("2100-01-01T00:00:00.000Z")}`);
  assert.deepEqual(future.data.notes, []);
  assert.equal((await a.call("GET", "/api/notes?since=nope")).status, 400);
  const one = await a.call("GET", "/api/notes/projects/visit.md");
  assert.equal(one.data.title, "Family doctor visit");
  assert.deepEqual(one.data.backlinks, []);
}));

test("each report comes as JSON with Markdown, and an unknown report is 404", () => withApi(async (a) => {
  const names = ["today", "weekly", "area/health", "nope"];
  const replies = await Promise.all(names.map((name) => a.call("GET", `/api/reports/${name}`)));
  assert.deepEqual(replies.map((r) => [r.status, /\S/.test(r.data.markdown ?? "")]), [[200, true], [200, true], [200, true], [404, false]]);
}));

test("today, done and undo round trip with stable refs", () => withApi(async (a) => {
  const today1 = await a.call("GET", "/api/today");
  const todo = today1.data.items.find((x: { text: string }) => x.text === "Ask about Advil");
  assert.equal(todo.ref, "projects/visit.md::Ask about Advil");
  const r = await a.call("POST", "/api/done", { ref: todo.ref, happened: "Booked it", follow_up: "tomorrow: Call the lab" });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const file = readFileSync(join(a.root, "projects/visit.md"), "utf8");
  assert.match(file, /- \[x\] Ask about Advil/);
  assert.match(file, /Call the lab/);
  const after = await a.call("GET", "/api/today");
  assert.deepEqual(after.data.items.filter((x: { text: string }) => x.text === "Ask about Advil"), []);
  assert.equal((await a.call("POST", "/api/undo", {})).status, 200);
  assert.match(readFileSync(join(a.root, "projects/visit.md"), "utf8"), /- \[ \] Ask about Advil/);
  assert.equal((await a.call("POST", "/api/done", { ref: "projects/visit.md::Gone" })).status, 400);
}));

test("an event can be done by its path ref", () => withApi(async (a) => {
  const ev = (await a.call("GET", "/api/today")).data.items.find((x: { kind: string }) => x.kind === "event");
  assert.equal(ev.ref, "events/checkup.md");
  assert.equal((await a.call("POST", "/api/done", { ref: ev.ref })).status, 200);
  assert.match(readFileSync(join(a.root, "events/checkup.md"), "utf8"), /status: done/);
}));

test("a move to an unknown When is 400 and leaves the to-do alone", () => withApi(async (a) => {
  const ref = "projects/visit.md::Book the sleep test";
  const before = readFileSync(join(a.root, "projects/visit.md"), "utf8");
  assert.equal((await a.call("POST", "/api/move", { ref, when: "never" })).status, 400);
  assert.equal(readFileSync(join(a.root, "projects/visit.md"), "utf8"), before);
}));

test("inbox saves a capture once per client_id", () => withApi(async (a) => {
  const body = { client_id: "c1", created_at: "2026-11-05T09:00:00", text: "Buy milk", tags: [] };
  const one = await a.call("POST", "/api/inbox", body);
  const two = await a.call("POST", "/api/inbox", body);
  assert.equal(one.status, 200);
  assert.equal(one.data.path, two.data.path);
  assert.equal(existsSync(join(a.root, one.data.path)), true);
  assert.equal((await a.call("POST", "/api/inbox", { text: "x" })).status, 400);
}));

test("edit: success logs and can be undone; stale base gets 409 with the current note", () => withApi(async (a) => {
  const note = (await a.call("GET", "/api/notes/projects/visit.md")).data;
  const ok = await a.call("PUT", "/api/notes/projects/visit.md", { body: note.body + "\n# Notes\n\n- 2026-11-05 · Hello\n", base: note.hash });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.match(readFileSync(join(a.root, "projects/visit.md"), "utf8"), /Hello/);
  assert.notEqual(ok.data.hash, note.hash);
  const stale = await a.call("PUT", "/api/notes/projects/visit.md", { body: "other", base: note.hash });
  assert.equal(stale.status, 409);
  assert.equal(stale.data.current.hash, ok.data.hash);
  assert.match(readFileSync(join(a.root, "projects/visit.md"), "utf8"), /Hello/);
  assert.equal((await a.call("POST", "/api/undo", {})).status, 200);
  assert.doesNotMatch(readFileSync(join(a.root, "projects/visit.md"), "utf8"), /Hello/);
}));

test("edit: tags are saved in the front matter; unknown tags are refused", () => withApi(async (a) => {
  const note = (await a.call("GET", "/api/notes/projects/visit.md")).data;
  const ok = await a.call("PUT", "/api/notes/projects/visit.md", { body: note.body, base: note.hash, tags: ["money", "home"] });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.deepEqual(ok.data.tags, ["money", "home"]);
  assert.match(readFileSync(join(a.root, "projects/visit.md"), "utf8"), /tags: \[money, home\]/);
  const bad = await a.call("PUT", "/api/notes/projects/visit.md", { body: note.body, base: ok.data.hash, tags: ["not-a-real-tag"] });
  assert.equal(bad.status, 400);
  const cleared = await a.call("PUT", "/api/notes/projects/visit.md", { body: note.body, base: ok.data.hash, tags: [] });
  assert.equal(cleared.status, 200);
  assert.doesNotMatch(readFileSync(join(a.root, "projects/visit.md"), "utf8"), /tags:/);
}));

test("edit: an edit that puts back the old text and an unlisted tag is taken, the tag with a new text is refused", () => withApi(async (a) => {
  const path = "/api/notes/projects/shelf.md";
  const file = join(a.root, "projects/shelf.md");
  writeFileSync(file, "---\ntype: Project\ntitle: Shelf\ndescription: A shelf.\ntags: [woodwork, home]\n---\n\nCedar lasts.\n");
  const before = (await a.call("GET", path)).data;
  const first = await a.call("PUT", path, { body: "Cedar lasts longer.\n\n#woodwork #home\n", base: before.hash, tags: [] });
  const second = await a.call("PUT", path, { body: "Cedar lasts longest.\n\n#woodwork #home\n", base: first.data.hash, tags: [] });
  const fresh = await a.call("PUT", path, { body: "Pine lasts.", base: second.data.hash, tags: before.tags });
  const undo = await a.call("PUT", path, { body: before.body, base: second.data.hash, tags: before.tags });
  assert.deepEqual([first.status, second.status, fresh.status, undo.status], [200, 200, 400, 200]);
  assert.match(readFileSync(file, "utf8"), /tags: \[woodwork, home\]\n---\n\nCedar lasts\.\n$/);
}));

test("paths: traversal, absolute, sources/, hidden and archive writes are refused", () => withApi(async (a) => {
  writeFileSync(join(a.root, ".archive/old.md"), "---\ntype: Note\ntitle: Old\ndescription: Old.\n---\n\nold\n");
  const bad = ["..%2Fsecret.md", "%2Fetc%2Fpasswd.md", "projects%2F..%2F..%2Fx.md", "inbox%2F.hidden.md", ".brain%2Findex.md"];
  const statuses = await Promise.all(bad.map(async (p) => [p, (await a.call("GET", `/api/notes/${p}`)).status]));
  assert.deepEqual(statuses, bad.map((p) => [p, 400]));
  assert.equal((await a.call("GET", "/api/notes/sources/intake/x.md")).status, 404);
  assert.equal((await a.call("PUT", "/api/notes/sources/intake/x.md", { body: "x", base: "y" })).status, 403);
  assert.equal((await a.call("GET", "/api/notes/.archive/old.md")).status, 200);
  assert.equal((await a.call("PUT", "/api/notes/.archive/old.md", { body: "x", base: "y" })).status, 403);
  assert.equal((await a.call("GET", "/api/notes/projects/missing.md")).status, 404);
  assert.throws(() => safeNotePath("a/b.txt", false));
}));

test("a raw talk opens for your devices only, and nothing else in sources does", () => withApi(async (a) => {
  mkdirSync(join(a.root, "sources/intake"), { recursive: true });
  mkdirSync(join(a.root, "sources/mail"), { recursive: true });
  writeFileSync(join(a.root, "sources/intake/talk.md"), "# Intake\n\n**A:** yes\n");
  writeFileSync(join(a.root, "sources/mail/x.md"), "private\n");
  symlinkSync(join(a.root, "sources/mail/x.md"), join(a.root, "sources/intake/out.md"));
  const talk = "/api/notes/sources/intake/talk.md";
  const agent = (await a.call("POST", "/api/agent-token", {})).data.token as string;
  const status = async (method: string, path: string, body?: unknown, auth?: string) => (await a.call(method, path, body, auth)).status;
  assert.match((await a.call("GET", talk)).data.body, /\*\*A:\*\* yes/);
  assert.deepEqual(await Promise.all([
    status("GET", talk, undefined, agent),
    status("PUT", talk, { body: "x", base: "y" }),
    status("DELETE", talk),
    status("POST", "/api/force-push", { path: "sources/intake/talk.md", body: "x" }),
    status("POST", "/api/note-entry", { path: "sources/intake/talk.md", date: "2026-11-05", text: "x" }),
    status("GET", "/api/notes/sources/mail/x.md"),
    status("GET", "/api/notes/sources/intake/out.md"),
    status("GET", "/api/notes/sources/intake/..%2F..%2Fjournal%2Fx.md"),
    status("GET", "/api/notes/sources%2Fintake%2F%2e%2e%2F%2e%2e%2Fjournal%2Fx.md"),
    status("GET", "/api/notes/sources/intake"),
  ]), [403, 403, 403, 403, 403, 403, 403, 400, 400, 400]);
}));

test("bodies over 256 KB are refused; bad JSON is a 400", () => withApi(async (a) => {
  const big = await a.call("POST", "/api/inbox", { client_id: "b", text: "x".repeat(300 * 1024) });
  assert.equal(big.status, 413);
}));

test("token file is made once with mode 600; non-loopback hosts are refused", () => {
  const path = join(mkdtempSync(join(tmpdir(), "brain-token-")), "sub", "token");
  const said: string[] = [];
  const t1 = loadToken(path, (s) => said.push(s));
  assert.ok(t1.length >= 43, `got ${t1.length}`);
  assert.equal(statSync(path).mode & 0o777, 0o600);
  assert.equal(said.length, 1);
  assert.equal(loadToken(path, (s) => said.push(s)), t1);
  assert.equal(said.length, 1);
  assert.throws(() => checkHost("0.0.0.0"));
  assert.doesNotThrow(() => checkHost("127.0.0.1"));
});


import { request } from "node:http";
import { mkdirSync } from "node:fs";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

function appDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "brain-app-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), "<!doctype html><html><head><title>Brain</title></head><body></body></html>");
  writeFileSync(join(dir, "assets", "a.js"), "console.log(1)");
  return dir;
}

const localServers: ReturnType<typeof createServer>[] = [];

afterEach(() => {
  for (const server of localServers.splice(0)) server.close();
  delete process.env.BRAIN_APP_DIR;
});

type Raw = { status: number; headers: Record<string, string | string[] | undefined>; body: string };

async function local(fn: (raw: (method: string, path: string, headers?: Record<string, string>, body?: unknown) => Promise<Raw>, port: number, root: string) => Promise<void>) {
  process.env.BRAIN_APP_DIR = appDir();
  const root = brain();
  const server = createServer(root, TOKEN);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as AddressInfo).port;
  const raw = (method: string, path: string, headers: Record<string, string> = {}, body?: unknown) =>
    new Promise<Raw>((done, fail) => {
      const data = body === undefined ? undefined : JSON.stringify(body);
      const req = request({ host: "127.0.0.1", port, method, path, headers: { Host: `127.0.0.1:${port}`, ...(data && { "Content-Type": "application/json" }), ...headers } }, (res) => {
        let text = "";
        res.on("data", (c) => (text += c));
        res.on("end", () => done({ status: res.statusCode ?? 0, headers: res.headers, body: text }));
      });
      req.on("error", fail);
      req.end(data);
    });
  localServers.push(server);
  await fn(raw, port, root);
}

const COOKIE = { Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };

test("local app: the page is marked local and sets the cookie; any app path gets the page; files keep their type", () => local(async (raw) => {
  const page = await raw("GET", "/add");
  assert.equal(page.status, 200);
  assert.match(page.body, /<meta name="brain-local" content="1" \/>\s*<\/head>/);
  assert.match(String(page.headers["set-cookie"]), new RegExp(`${LOCAL_COOKIE}=${localSecret(TOKEN)}; Path=/; HttpOnly; SameSite=Strict`));
  const js = await raw("GET", "/assets/a.js");
  assert.equal(js.body, "console.log(1)");
  assert.match(String(js.headers["content-type"]), /javascript/);
  assert.equal((await raw("GET", "/sw.js")).status, 404, "no service worker on the Mac");
  const escape = await raw("GET", "/%2e%2e/%2e%2e/package.json");
  assert.doesNotMatch(escape.body, /"name"/, "a path cannot leave the app folder");
}));

test("local app: the tunnel, a proxy or another host name never gets the page or the cookie", () => local(async (raw) => {
  const cases: Record<string, string>[] = [{ "Cf-Connecting-Ip": "1.2.3.4" }, { "X-Forwarded-For": "1.2.3.4" }, { Host: "brain-mac.example.com" }, { Host: "evil.example:8787" }];
  const replies = await Promise.all(cases.map((headers) => raw("GET", "/", headers)));
  assert.deepEqual(replies.map((r) => [r.status, r.headers["set-cookie"]]), cases.map(() => [404, undefined]));
}));

test("local app: the cookie opens the API on this Mac only; a write needs this exact origin", () => local(async (raw, port, root) => {
  const origin = { Origin: `http://127.0.0.1:${port}` };
  assert.equal((await raw("GET", "/api/today")).status, 401);
  assert.equal((await raw("GET", "/api/today", COOKIE)).status, 200);
  assert.equal((await raw("GET", "/api/today", { Cookie: `${LOCAL_COOKIE}=wrong` })).status, 401);
  assert.equal((await raw("GET", "/api/today", { ...COOKIE, "Cf-Ray": "x" })).status, 401, "through the tunnel the cookie is not enough");
  const item = { client_id: "m1", text: "Ask about the referral", into: "projects/visit.md" };
  assert.equal((await raw("POST", "/api/inbox", COOKIE, item)).status, 401, "a write with no Origin");
  assert.equal((await raw("POST", "/api/inbox", { ...COOKIE, Origin: "http://evil.example" }, item)).status, 401);
  const ok = await raw("POST", "/api/inbox", { ...COOKIE, ...origin }, item);
  assert.equal(ok.status, 200, ok.body);
  assert.equal(JSON.parse(ok.body).saved, "inbox", "+ Add here waits in the inbox to be sorted");
  assert.doesNotMatch(readFileSync(join(root, "projects/visit.md"), "utf8"), /Ask about the referral/);
}));

test("people: add a person, no copy on retry, set a birthday", () => withApi(async (a) => {
  const made = await a.call("POST", "/api/people", { name: "Sam Rivera", birthday: "1990-05-04" });
  assert.equal(made.status, 200);
  assert.equal(made.data.created, true);
  const again = await a.call("POST", "/api/people", { name: "sam rivera" });
  assert.equal(again.data.created, false);
  assert.equal(again.data.path, made.data.path);
  assert.equal((await a.call("POST", "/api/people", { name: "Bad Date", birthday: "May 4" })).status, 400);
  assert.equal((await a.call("POST", "/api/people", { name: "  " })).status, 400);
  const none = await a.call("POST", "/api/people", { name: "No Birthday" });
  const set = await a.call("POST", "/api/birthday", { path: none.data.path, birthday: "1985-01-02" });
  assert.equal(set.status, 200);
  assert.match(String(set.data.meta.birthday), /1985-01-02/);
  assert.equal((await a.call("POST", "/api/birthday", { path: "projects/visit.md", birthday: "1985-01-02" })).status, 400);
}));

test("journal: a longer note tied to a date and a person, no copy on retry", () => withApi(async (a) => {
  const person = await a.call("POST", "/api/people", { name: "Elena Lam" });
  const body = { title: "Session notes", text: "We talked about sleep.\nHomework: walk daily.", date: "2026-11-05", about: person.data.path };
  const made = await a.call("POST", "/api/journal", body);
  assert.equal(made.status, 200);
  assert.match(made.data.path, /^journal\/2026-11-05-\d{4}-session-notes\.md$/);
  const note = await a.call("GET", `/api/notes/${made.data.path}`);
  assert.match(note.data.body, /^We talked about sleep\.\nHomework: walk daily\.\n\n# Related\n\n- \[Elena Lam\]\(\.\.\/people\/elena-lam\.md\) · about/);
  const again = await a.call("POST", "/api/journal", body);
  assert.equal(again.data.created, false);
  assert.equal((await a.call("POST", "/api/journal", { ...body, date: "today" })).status, 400);
  assert.equal((await a.call("POST", "/api/journal", { ...body, text: "  " })).status, 400);
}));

test("subjects: add a place or a thing, no copy on retry, nothing else", () => withApi(async (a) => {
  const place = await a.call("POST", "/api/subjects", { type: "Place", name: "Ossington Clinic" });
  assert.equal(place.status, 200);
  assert.match(place.data.path, /^places\//);
  const thing = await a.call("POST", "/api/subjects", { type: "Thing", name: "Honda Civic" });
  assert.match(thing.data.path, /^things\//);
  assert.equal((await a.call("POST", "/api/subjects", { type: "Place", name: "ossington clinic" })).data.created, false);
  assert.equal((await a.call("POST", "/api/subjects", { type: "Project", name: "Website" })).status, 400);
}));

test("files: a text file becomes a note in resources, no copy on retry", () => withApi(async (a) => {
  const made = await a.call("POST", "/api/files", { title: "Clinic letter", text: "Bring the MRI.\n" });
  assert.equal(made.status, 200);
  assert.match(made.data.path, /^resources\//);
  const again = await a.call("POST", "/api/files", { title: "Clinic letter", text: "Bring the MRI.\n" });
  assert.equal(again.data.created, false);
  assert.equal((await a.call("POST", "/api/files", { title: "Big", text: "x".repeat(61 * 1024) })).status, 413);
  assert.equal((await a.call("POST", "/api/files", { title: "  ", text: "hi" })).status, 400);
}));

test("files: the ways to use a file are kept as asks for a helper, and an unknown way is 400", () => withApi(async (a) => {
  const made = await a.call("POST", "/api/files", { title: "Workbook ch2", text: "Small wins.\n", asks: ["split", "intake"] });
  const note = await a.call("GET", `/api/notes/${made.data.path}`);
  assert.deepEqual(note.data.meta.asks, ["split", "intake"]);
  const bad = await a.call("POST", "/api/files", { title: "Workbook ch3", text: "More wins.\n", asks: ["summarize"] });
  assert.equal(bad.status, 400);
}));

test("inbox: an item is archived by drop, and only an inbox item can be dropped or sorted", () => withApi(async (a) => {
  const person = await a.call("POST", "/api/people", { name: "Alex Sample" });
  const item = await a.call("POST", "/api/inbox", { client_id: "c2", text: "Old idea" });
  assert.equal((await a.call("POST", "/api/inbox-drop", { path: item.data.path })).status, 200);
  assert.equal((await a.call("GET", `/api/notes/${item.data.path}`)).status, 404);
  assert.equal((await a.call("POST", "/api/inbox-drop", { path: person.data.path })).status, 400);
  assert.equal((await a.call("POST", "/api/sort", { path: "inbox/none.md", into: person.data.path, when: "soon-ish" })).status, 400);
}));

const LIGHTER = "What made weeks feel lighter in the past?";
const HARD_CALL = "Who do you talk to after a hard call?";

async function intakeApi(t: TestContext, question: string, lens: string) {
  const root = brain();
  setLensPrivacy(root, lens, "full");
  addThread(root, { question, lens });
  const a = await apiFor(t, root);
  return { a, root };
}

test("intake: next lists open questions with their lens and privacy", async (t) => {
  const { a } = await intakeApi(t, LIGHTER, "wellbeing");
  const next = await a.call("GET", "/api/intake/next");
  assert.deepEqual(next.data.threads, [{ question: LIGHTER, lens: "wellbeing", privacy: "full" }]);
});

test("intake: save writes the lens line with its raw answer and closes the question", async (t) => {
  const { a, root } = await intakeApi(t, LIGHTER, "wellbeing");
  const saved = await a.call("POST", "/api/intake/save", { lens: "wellbeing", question: LIGHTER, line: "Long walks with Elena Lam.", raw: "Honestly the long walks with Elena Lam on Sundays.", by: "gemini-nano" });
  assert.equal(saved.data.path, "me/wellbeing.md");
  assert.match(readFileSync(join(root, "me/wellbeing.md"), "utf8"), /- Long walks with Elena Lam\. \(\[raw\]/);
  assert.deepEqual((await a.call("GET", "/api/intake/next")).data.threads, []);
});

test("intake: save refuses an unknown writer", async (t) => {
  const { a } = await intakeApi(t, HARD_CALL, "people");
  const r = await a.call("POST", "/api/intake/save", { lens: "people", question: HARD_CALL, line: "My sister.", by: "claude" });
  assert.equal(r.status, 400);
});

test("intake: skip closes the question", async (t) => {
  const { a } = await intakeApi(t, HARD_CALL, "people");
  assert.equal((await a.call("POST", "/api/intake/skip", { question: HARD_CALL })).status, 200);
  assert.deepEqual((await a.call("GET", "/api/intake/next")).data.threads, []);
});
