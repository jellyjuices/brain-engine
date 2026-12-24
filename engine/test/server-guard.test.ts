import { test } from "node:test";
import assert from "node:assert/strict";
import { connect } from "node:net";
import { startApi, withApi } from "./api-helpers.ts";

function rawGet(base: string, path: string): Promise<string> {
  const { hostname, port } = new URL(base);
  return new Promise((resolve, reject) => {
    let out = "";
    const socket = connect(Number(port), hostname, () => socket.write(`GET ${path} HTTP/1.1\r\nHost: ${hostname}:${port}\r\nConnection: close\r\n\r\n`));
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => (out += chunk));
    socket.on("end", () => resolve(out));
    socket.on("error", reject);
  });
}

test("a bad address gets 400 and the server stays up", () => withApi(async (a) => {
  assert.match(await rawGet(a.base, "//"), /^HTTP\/1\.1 400 /);
  assert.equal((await a.call("GET", "/api/health", undefined, null)).status, 200);
}));

test("an unexpected error gets 500 with no detail", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const api = await startApi({ agentTokenFile: import.meta.dirname });
  t.after(() => api.close());
  const res = await api.call("GET", "/api/log", undefined, "made-up");
  assert.equal(res.status, 500);
  assert.deepEqual(res.data, { error: "Something went wrong." });
  assert.equal(logged.mock.callCount(), 1);
});
