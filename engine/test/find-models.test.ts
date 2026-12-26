import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createServer, type RequestListener } from "node:http";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { helperOff, setHelperLines } from "./helper-fake.ts";
import { findModels } from "../src/helper/find-models.ts";

const TOKEN = "made-up-token";
const listOf = (...ids: string[]) => JSON.stringify({ object: "list", data: ids.map((id) => ({ id, object: "model" })) });

async function modelServer(t: TestContext, answer: RequestListener): Promise<string> {
  const server = createServer(answer).listen(0, "127.0.0.1");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  await once(server, "listening");
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const says = (text: string): RequestListener => (req, res) => void res.writeHead(req.url === "/v1/models" ? 200 : 404).end(text);
const locked = (text: string): RequestListener => (req, res) => void res.writeHead(req.headers.authorization === `Bearer ${TOKEN}` ? 200 : 401).end(text);

test("two servers show their models, and a slow, locked, moved or broken one shows nothing", async (t) => {
  helperOff();
  const limit = AbortSignal.timeout.bind(AbortSignal);
  const limits: number[] = [];
  t.mock.method(AbortSignal, "timeout", (ms: number) => (limits.push(ms), limit(200)));
  const first = await modelServer(t, says(listOf("garden:7b", "shed/roof 2b")));
  const second = await modelServer(t, says(listOf("river:9b")));
  const answers: RequestListener[] = [
    () => {},
    (_req, res) => void res.writeHead(200).write('{"data": ['),
    locked(listOf("locked:1b")),
    (_req, res) => void res.writeHead(307, { Location: `${first}/v1/models` }).end(),
    says("<html>Hello</html>"),
    says("null"),
    says('{"done": true}'),
  ];
  const others = await Promise.all(answers.map((answer) => modelServer(t, answer)));
  const usual = [{ from: "Ollama", url: first }, ...others.map((url) => ({ from: "Other", url })), { from: "LM Studio", url: second }];
  assert.deepEqual(await findModels(usual), [
    { name: "garden:7b", from: "Ollama", url: first },
    { name: "shed/roof 2b", from: "Ollama", url: first },
    { name: "river:9b", from: "LM Studio", url: second },
  ]);
  assert.deepEqual(limits, usual.map(() => 1_000));
});

test("the servers are asked at the same time", async (t) => {
  helperOff();
  const waiting: (() => void)[] = [];
  const together: RequestListener = (_req, res) => {
    waiting.push(() => res.end(listOf("garden:7b")));
    if (waiting.length === 2) waiting.forEach((answer) => answer());
  };
  const usual = [{ from: "Ollama", url: await modelServer(t, together) }, { from: "LM Studio", url: await modelServer(t, together) }];
  assert.deepEqual((await findModels(usual)).map((model) => model.from), ["Ollama", "LM Studio"]);
});

test("no server gives an empty list", async (t) => {
  helperOff();
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  server.close();
  await once(server, "close");
  assert.deepEqual(await findModels([{ from: "Ollama", url }]), []);
});

test("the address that is set shows once, with its token, and no other server gets the token", async (t) => {
  const seen: (string | undefined)[] = [];
  const set = await modelServer(t, locked(listOf("locked:1b")));
  const other = await modelServer(t, (req, res) => {
    seen.push(req.headers.authorization);
    says(listOf("river:9b"))(req, res);
  });
  const byName = set.replace("127.0.0.1", "localhost");
  setHelperLines({ BRAIN_HELPER_URL: byName, BRAIN_HELPER_MODEL: "locked:1b", BRAIN_HELPER_TOKEN: TOKEN });
  const river = { name: "river:9b", from: "LM Studio", url: other };
  assert.deepEqual(await findModels([{ from: "Ollama", url: set }, { from: "LM Studio", url: other }]), [{ name: "locked:1b", from: "Ollama", url: byName }, river]);
  assert.deepEqual(await findModels([{ from: "LM Studio", url: other }]), [river, { name: "locked:1b", from: "Model server", url: byName }]);
  assert.deepEqual(seen, [undefined, undefined]);
});
