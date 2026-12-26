import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer, type IncomingHttpHeaders } from "node:http";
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

async function startServer(): Promise<{ port: number; close: () => void; sent: string[] }> {
  const sent: string[] = [];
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
          sent.push(data.client_id);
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
        sent,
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

async function serve(t: { after: (fn: () => unknown) => void }): Promise<{ port: number; sent: string[] }> {
  const { port, close, sent } = await startServer();
  t.after(close);
  return { port, sent };
}

test("non-brain line passes through unchanged", async (t) => {
  setup();
  const { port } = await serve(t);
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

test("a queued line is resent with the same client_id when the server is up, and a brain line prints nothing", async (t) => {
  setup();
  const result1 = await runScript("Brain, call the dentist", 1);
  assert.equal(result1.status, 0);
  const lines1 = readFileSync(queueFile, "utf8").trim().split("\n").filter((l) => l.length > 0);
  const firstClient = JSON.parse(lines1[0]).client_id;

  const { port, sent } = await serve(t);
  const result2 = await runScript("Brain, water the plants", port);
  assert.deepEqual([result2.status, result2.stdout, result2.stderr], [0, "", ""]);

  assert.equal(sent[0], firstClient);
  assert.equal(sent.length, 2);
  const content = readFileSync(queueFile, "utf8").trim();
  assert.equal(content, "", "queue should be empty after resend");
});

const WORDS = "Brain, water the plants";
const states = [
  { name: "hex on", file: { hex: { on: true, setup: {} } }, stdout: "", sent: 1 },
  { name: "hex off", file: { hex: { on: false, setup: {} } }, stdout: WORDS, sent: 0 },
  { name: "no state for hex", file: { calendar: { on: false, setup: {} } }, stdout: "", sent: 1 },
];

for (const c of states) {
  test(`with ${c.name}, a brain line sends ${c.sent}`, async (t) => {
    setup();
    writeFileSync(join(tmpDir, "plugins.json"), JSON.stringify(c.file, null, 2));
    const { port, sent } = await serve(t);
    const result = await runScript(WORDS, port);
    assert.deepEqual([result.status, result.stdout, sent.length], [0, c.stdout, c.sent]);
  });
}

test("a queue waits while hex is off and goes out when it is on again", async (t) => {
  setup();
  await runScript("Brain, call the dentist", 1);
  const waiting = readFileSync(queueFile, "utf8");
  const { port, sent } = await serve(t);

  writeFileSync(join(tmpDir, "plugins.json"), JSON.stringify({ hex: { on: false, setup: {} } }));
  await runScript(WORDS, port);
  assert.deepEqual([sent.length, readFileSync(queueFile, "utf8")], [0, waiting]);

  writeFileSync(join(tmpDir, "plugins.json"), JSON.stringify({ hex: { on: true, setup: {} } }));
  await runScript(WORDS, port);
  assert.deepEqual([sent.length, readFileSync(queueFile, "utf8")], [2, ""]);
});
