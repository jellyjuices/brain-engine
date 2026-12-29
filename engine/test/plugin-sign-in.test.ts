import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configDir } from "../src/core/home.ts";
import { readLink } from "../src/helper/pull-mcp.ts";
import { reachFor } from "../src/helper/pull-tools.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";
import { type Api, apiFor, TOKEN } from "./api-helpers.ts";
import { fakeOAuth } from "./oauth-fake.ts";
import { connectFigma, fakeMcp, setOutside } from "./pull-fake.ts";

const LINK = "https://www.figma.com/design/AbC123xyz/Checkout-flow?node-id=12-34";

beforeEach(() => {
  process.env.BRAIN_CONFIG = mkdtempSync(join(tmpdir(), "brain-sign-in-"));
});
const signIn = () => join(configDir(), "plugin-figma-account");

function connect(api: Api) {
  const headers = { Authorization: `Bearer ${TOKEN}`, Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}`, Origin: api.base };
  return fetch(`${api.base}/api/plugins/connect/figma`, { method: "POST", headers });
}

test("Connect Figma signs in with PKCE, keeps the token in the config folder and never sends it to the app", async (t) => {
  const oauth = await fakeOAuth();
  t.after(oauth.close);
  setOutside({ FIGMA_MCP_URL: oauth.mcp });
  const api = await apiFor(t);
  const sent = new URL(((await (await connect(api)).json()) as { url: string }).url);
  const query = Object.fromEntries(sent.searchParams);
  oauth.challenge = query.code_challenge;

  const back = await fetch(`${api.base}/oauth/callback?code=code-sample&state=${query.state}`, { redirect: "manual" });
  const read = await api.call("GET", "/api/plugins");

  const figma = read.data.plugins.find((p: { name: string }) => p.name === "figma");
  assert.deepEqual(
    [sent.origin + sent.pathname, query.client_id, query.code_challenge_method, query.redirect_uri, query.resource, back.status, back.headers.get("location")],
    [`${oauth.url}/authorize`, "client-sample", "S256", `${api.base}/oauth/callback`, oauth.mcp, 302, "/settings/plugins/figma"],
  );
  assert.deepEqual([figma.state, figma.setup[0], JSON.stringify(read.data).includes("access-sample")], ["on", { key: "account", label: "Figma account", kind: "oauth", help: figma.setup[0].help, saved: true }, false]);
  assert.deepEqual([JSON.parse(readFileSync(signIn(), "utf8")).access_token, statSync(signIn()).mode & 0o777], ["access-sample", 0o600]);
});

test("a sign-in that comes back with a state Brain never made is refused and saves no token", async (t) => {
  const oauth = await fakeOAuth();
  t.after(oauth.close);
  setOutside({ FIGMA_MCP_URL: oauth.mcp });
  const api = await apiFor(t);
  await connect(api);

  const back = await fetch(`${api.base}/oauth/callback?code=code-sample&state=made-up-state`, { redirect: "manual" });

  assert.deepEqual([back.status, await back.text(), oauth.grants, existsSync(signIn())], [400, "This sign-in is too old. Go back to Brain and try again.\n", [], false]);
});

test("an old token is refreshed before a read, and the read carries the new one", async (t) => {
  const oauth = await fakeOAuth();
  const mcp = await fakeMcp();
  t.after(() => (oauth.close(), mcp.close()));
  mcp.text = "Frame Checkout flow.";
  connectFigma(mcp.url, "access-old", { token_url: `${oauth.url}/token`, refresh_token: "refresh-sample", expires_at: 1 });

  await readLink(reachFor("figma", LINK)!);

  assert.deepEqual([mcp.seen.at(-1)?.auth, JSON.parse(readFileSync(signIn(), "utf8")).access_token, oauth.grants[0].grant_type], ["Bearer access-new", "access-new", "refresh_token"]);
});
