import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

interface FakeOAuth {
  url: string;
  mcp: string;
  challenge: string;
  grants: Record<string, string>[];
  close: () => void;
}

const json = (res: ServerResponse, status: number, body: object) =>
  void res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));

async function bodyOf(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

const S256 = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

function token(fake: FakeOAuth, form: Record<string, string>, res: ServerResponse) {
  fake.grants.push(form);
  if (form.grant_type === "refresh_token" && form.refresh_token === "refresh-sample") return json(res, 200, { access_token: "access-new", expires_in: 3600 });
  if (form.grant_type !== "authorization_code" || S256(form.code_verifier ?? "") !== fake.challenge) return json(res, 400, { error: "invalid_grant" });
  json(res, 200, { access_token: "access-sample", refresh_token: "refresh-sample", expires_in: 3600, token_type: "Bearer" });
}

export async function fakeOAuth(): Promise<FakeOAuth> {
  const fake: FakeOAuth = { url: "", mcp: "", challenge: "", grants: [], close: () => {} };
  const server = createServer(async (req, res) => {
    const path = new URL(req.url ?? "/", fake.url).pathname;
    const body = await bodyOf(req);
    if (path === "/mcp") return void res.writeHead(401, { "WWW-Authenticate": `Bearer resource_metadata="${fake.url}/.well-known/oauth-protected-resource/mcp"` }).end();
    if (path === "/.well-known/oauth-protected-resource/mcp") return json(res, 200, { resource: fake.mcp, authorization_servers: [fake.url] });
    if (path === "/.well-known/oauth-authorization-server") return json(res, 200, { issuer: fake.url, authorization_endpoint: `${fake.url}/authorize`, token_endpoint: `${fake.url}/token`, registration_endpoint: `${fake.url}/register` });
    if (path === "/register") return json(res, 201, { client_id: "client-sample", redirect_uris: JSON.parse(body).redirect_uris });
    if (path === "/token") return token(fake, Object.fromEntries(new URLSearchParams(body)), res);
    json(res, 404, { error: "not_found" });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  fake.mcp = `${fake.url}/mcp`;
  fake.close = () => (server.closeAllConnections(), server.close());
  return fake;
}
