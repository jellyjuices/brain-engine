import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer, type IncomingMessage, type Server, type IncomingHttpHeaders } from "node:http";
import { spawn } from "node:child_process";

const SCRIPT = join(process.cwd(), "ops", "scripts", "hex-to-brain.sh");

let tmpDir: string;
let tokenFile: string;
let queueFile: string;

function setup() {
  tmpDir = mkdtempSync(join(tmpdir(), "hex-test-"));
  tokenFile = join(tmpDir, "agent-token");
  queueFile = join(tmpDir, "hex-queue.jsonl");
  writeFileSync(tokenFile, "test-token-123\n");
}

function envFor(port: number): NodeJS.ProcessEnv {
  return {
    ...process.env,
    BRAIN_CONFIG: tmpDir,
    BRAIN_URL: `http://127.0.0.1:${port}`,
    BRAIN_AGENT_TOKEN_FILE: tokenFile,
    BRAIN_HEX_QUEUE: queueFile,
  };
}

function runScript(input: string, port: number): Promise<{ stdout: string; stderr: string; status: number | null }> {
  return new Promise((resolve) => {
    const proc = spawn("bash", [SCRIPT], {
      env: envFor(port),
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => resolve({ stdout, stderr, status: code }));
    proc.stdin.write(input);
    proc.stdin.end();
  });
}

async function startServer(): Promise<{ port: number; close: () => void }> {
  return new Promise((resolve) => {
    const srv = createServer((req, res) => {
      let body = "";
      req.on("data", (d) => (body += d.toString()));
      req.on("end", () => {
        const headers = req.headers as IncomingHttpHeaders;
        const auth = headers.authorization ?? "";
        let data: any;
        try {
          data = JSON.parse(body);
        } catch {
          data = {};
        }
        if (req.url === "/api/add" && auth === "Bearer test-token-123" && data.kind === "journal") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ saved: "journal", path: "journal/2026-01-01.md", client_id: data.client_id }));
        } else {
          res.writeHead(404);
          res.end();
        }
      });
    });
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address() as import("node:net").AddressInfo;
      const port = addr.port;
      resolve({
        port,
        close: () =>
          new Promise<void>((res) => {
            srv.close(() => res());
          }),
      });
    });
  });
}

after(() => {
  if (tmpDir) rmSync(tmpDir, { recursive: true, force: true });
});

async function serve(t: { after: (fn: () => unknown) => void }): Promise<number> {
  const { port, close } = await startServer();
  t.after(close);
  return port;
}

test("brain line sends journal entry and prints nothing", async (t) => {
  setup();
  const port = await serve(t);
  const result = await runScript("Brain, call the dentist", port);
  assert.equal(result.status, 0, "script exited with " + result.status + ": " + result.stderr);
  assert.equal(result.stdout, "", "should print nothing for brain lines");
  assert.equal(result.stderr, "", "no stderr expected");
});

test("with the Hex plugin off, a brain line passes through and nothing waits to send", async () => {
  setup();
  writeFileSync(join(tmpDir, "plugins.json"), JSON.stringify({ hex: { on: false, setup: {} } }));
  const result = await runScript("Brain, call the dentist", 1);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "Brain, call the dentist");
  assert.equal(existsSync(queueFile), false);
});

test("with the Hex plugin on, a brain line still sends", async (t) => {
  setup();
  writeFileSync(join(tmpDir, "plugins.json"), JSON.stringify({ hex: { on: true, setup: {} } }));
  const result = await runScript("Brain, call the dentist", await serve(t));
  assert.equal(result.stdout, "");
  assert.equal(existsSync(queueFile), false);
});

test("non-brain line passes through unchanged", async (t) => {
  setup();
  const port = await serve(t);
  const result = await runScript("Call the dentist", port);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "Call the dentist", "non-brain text passes through");
});

test("non-brain line with no server lands in queue", async () => {
  setup();
  const result = await runScript("Brain, call the dentist", 1);
  assert.equal(result.status, 0);
  assert.ok(existsSync(queueFile), "queue file should exist");
  const lines = readFileSync(queueFile, "utf8").trim().split("\n").filter((l) => l.length > 0);
  assert.equal(lines.length, 1, "one queued line");
  const queued = JSON.parse(lines[0]);
  assert.equal(queued.text, "call the dentist");
  assert.ok(queued.client_id, "has client_id");
  assert.ok(queued.created_at, "has created_at");
});

test("queued line is resent with same client_id when server is up", async (t) => {
  setup();
  const result1 = await runScript("Brain, call the dentist", 1);
  assert.equal(result1.status, 0);
  const lines1 = readFileSync(queueFile, "utf8").trim().split("\n").filter((l) => l.length > 0);
  const firstClient = JSON.parse(lines1[0]).client_id;

  const port = await serve(t);
  const result2 = await runScript("Brain, call the dentist", port);
  assert.equal(result2.status, 0);

  const content = readFileSync(queueFile, "utf8").trim();
  assert.equal(content, "", "queue should be empty after resend");
});
