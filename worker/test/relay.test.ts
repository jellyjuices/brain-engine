import { test } from "node:test";
import assert from "node:assert/strict";
import { call, login, makeEnv, post } from "./helpers.ts";

const relayHeaders = { "X-Relay-Token": "relay-tok" };

async function capture(env: Parameters<typeof call>[0], cookie: string, body: unknown) {
  return call(env, "/api/inbox", post(body, { Cookie: cookie }));
}

test("relay routes need the token, and a session cookie does not open them", async () => {
  const { env } = makeEnv();
  const cookie = await login(env);
  assert.equal((await call(env, "/relay/pending")).status, 401);
  assert.equal(
    (await call(env, "/relay/pending", { headers: { "X-Relay-Token": "wrong" } })).status,
    401,
  );
  assert.equal((await call(env, "/relay/pending", { headers: { Cookie: cookie } })).status, 401);
  assert.equal((await call(env, "/relay/ack", post({ client_ids: [] }))).status, 401);
  assert.equal((await call(env, "/relay/pending", { headers: relayHeaders })).status, 200);
});

test("the relay token is refused when RELAY_TOKEN is not set", async () => {
  const { env } = makeEnv({ RELAY_TOKEN: "" });
  assert.equal(
    (await call(env, "/relay/pending", { headers: { "X-Relay-Token": "" } })).status,
    401,
  );
});

test("inbox needs a session", async () => {
  const { env } = makeEnv();
  assert.equal((await call(env, "/api/inbox", post({ client_id: "a", text: "hi" }))).status, 401);
});

test("inbox stores a capture and pending returns it", async () => {
  const { env } = makeEnv();
  const cookie = await login(env);
  const res = await capture(env, cookie, {
    client_id: "a",
    text: "Buy milk",
    tags: ["errand"],
    created_at: "2026-11-05T09:00:00",
  });
  assert.equal(res.status, 200);
  const pending = (await (await call(env, "/relay/pending", { headers: relayHeaders })).json()) as {
    items: Record<string, unknown>[];
  };
  assert.deepEqual(pending.items, [
    { client_id: "a", created_at: "2026-11-05T09:00:00", text: "Buy milk", tags: ["errand"] },
  ]);
});

test("inbox refuses more than 64 KB", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  const res = await capture(env, cookie, { client_id: "big", text: "x".repeat(64 * 1024 + 1) });
  assert.equal(res.status, 413);
  assert.equal(db.inbox.size, 0);
  assert.equal(
    (await capture(env, cookie, { client_id: "ok", text: "x".repeat(60 * 1024) })).status,
    200,
  );
});

test("inbox needs client_id and text", async () => {
  const { env } = makeEnv();
  const cookie = await login(env);
  assert.equal((await capture(env, cookie, { text: "hi" })).status, 400);
  assert.equal((await capture(env, cookie, { client_id: "a", text: "  " })).status, 400);
});

test("a repeat client_id returns the first result and keeps the first text", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  const first = (await (await capture(env, cookie, { client_id: "a", text: "first" })).json()) as {
    received_at: number;
    duplicate: boolean;
  };
  assert.equal(first.duplicate, false);
  const second = (await (
    await capture(env, cookie, { client_id: "a", text: "second" })
  ).json()) as { received_at: number; duplicate: boolean };
  assert.equal(second.duplicate, true);
  assert.equal(second.received_at, first.received_at);
  assert.equal(db.inbox.size, 1);
  assert.equal(db.inbox.get("a")?.text, "first");
});

test("pending is oldest first", async () => {
  const { env, db } = makeEnv();
  function row(id: string, at: number) {
    return {
      client_id: id,
      created_at: "t",
      text: id,
      tags: "[]",
      received_at: at,
      into_path: null,
      from_path: null,
      toward_path: null,
    };
  }
  db.inbox.set("c", row("c", 300));
  db.inbox.set("a", row("a", 100));
  db.inbox.set("b", row("b", 200));
  const { items } = (await (
    await call(env, "/relay/pending", { headers: relayHeaders })
  ).json()) as { items: { client_id: string }[] };
  assert.deepEqual(
    items.map((i) => i.client_id),
    ["a", "b", "c"],
  );
});

test("ack deletes only the ids it is given", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  await Promise.all(["a", "b", "c"].map((id) => capture(env, cookie, { client_id: id, text: id })));
  const res = await call(
    env,
    "/relay/ack",
    post({ client_ids: ["a", "c", "missing"] }, relayHeaders),
  );
  assert.equal(res.status, 200);
  assert.deepEqual([...db.inbox.keys()], ["b"]);
  assert.equal((await call(env, "/relay/ack", post({ nope: 1 }, relayHeaders))).status, 400);
});

test("pending returns the into path a capture kept, and no into when it had none", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  assert.equal(
    (await capture(env, cookie, { client_id: "a", text: "tomorrow: ask", into: "people/omar.md" }))
      .status,
    200,
  );
  await capture(env, cookie, { client_id: "b", text: "hi", into: null });
  assert.equal(db.inbox.get("a")?.into_path, "people/omar.md");
  const { items } = (await (
    await call(env, "/relay/pending", { headers: relayHeaders })
  ).json()) as { items: { client_id: string; into?: string }[] };
  assert.deepEqual(items.map((item) => [item.client_id, item.into]).sort(), [
    ["a", "people/omar.md"],
    ["b", undefined],
  ]);
  assert.equal("into" in items.find((item) => item.client_id === "b")!, false);
});

test("inbox refuses a bad into path", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  const bad = [
    "../secret.md",
    "areas/../../x.md",
    "/etc/passwd.md",
    "areas/fitness.txt",
    "areas//x.md",
    "a\\b.md",
    "x".repeat(198) + ".md",
    7,
    "",
  ];
  const statuses = await Promise.all(
    bad.map(async (into, i) => [
      into,
      (await capture(env, cookie, { client_id: `bad-${i}`, text: "Call the dentist", into }))
        .status,
    ]),
  );
  assert.deepEqual(
    statuses,
    bad.map((into) => [into, 400]),
  );
  assert.equal(db.inbox.size, 0);
  assert.equal(
    (await capture(env, cookie, { client_id: "ok", text: "hi", into: "x".repeat(197) + ".md" }))
      .status,
    200,
  );
});

test("pending returns the from path a capture kept, and no from when it had none", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  assert.equal(
    (
      await capture(env, cookie, {
        client_id: "a",
        text: "tomorrow: ask",
        from: "resources/roof-quote.md",
      })
    ).status,
    200,
  );
  await capture(env, cookie, { client_id: "b", text: "hi", from: null });
  assert.equal(db.inbox.get("a")?.from_path, "resources/roof-quote.md");
  const { items } = (await (
    await call(env, "/relay/pending", { headers: relayHeaders })
  ).json()) as { items: { client_id: string; from?: string }[] };
  assert.deepEqual(items.map((item) => [item.client_id, item.from]).sort(), [
    ["a", "resources/roof-quote.md"],
    ["b", undefined],
  ]);
  assert.equal("from" in items.find((item) => item.client_id === "b")!, false);
});

test("inbox refuses a bad from path", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  assert.equal(
    (await capture(env, cookie, { client_id: "bad", text: "hi", from: "../secret.md" })).status,
    400,
  );
  assert.equal(db.inbox.size, 0);
});

test("pending on an inbox table made before from_path adds the column and answers 200", async () => {
  const { env, db } = makeEnv();
  db.hasFromPath = false;
  const res = await call(env, "/relay/pending", { headers: relayHeaders });
  assert.deepEqual([res.status, await res.json(), db.hasFromPath], [200, { items: [] }, true]);
});

test("an add to an inbox table made before from_path is stored", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  db.hasFromPath = false;
  const res = await capture(env, cookie, { client_id: "a", text: "Call the roofer" });
  assert.deepEqual([res.status, db.inbox.get("a")?.text], [200, "Call the roofer"]);
});

test("an add keeps the goal it is toward, on a table made before that column", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  db.hasFromPath = false;
  db.hasTowardPath = false;
  const added = await capture(env, cookie, { client_id: "g", text: "Run", toward: "goals/run.md" });
  const { items } = (await (
    await call(env, "/relay/pending", { headers: relayHeaders })
  ).json()) as { items: { toward?: string }[] };
  assert.deepEqual([added.status, items[0]?.toward], [200, "goals/run.md"]);
});

test("inbox refuses a bad toward path", async () => {
  const { env, db } = makeEnv();
  const cookie = await login(env);
  const res = await capture(env, cookie, { client_id: "g", text: "Run", toward: "../run.md" });
  assert.deepEqual([res.status, db.inbox.size], [400, 0]);
});
