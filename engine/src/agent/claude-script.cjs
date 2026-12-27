const { createInterface } = require("node:readline");

const META = "io.modelcontextprotocol/";
const SERVER_ERROR = -32000;
const PARSE_ERROR = -32700;
const PLAIN = /^[\x21-\x7e]+$/;
const REASONS = {
  401: "Your brain did not accept the token. Make a new token in your brain, then paste it in the settings of this extension.",
  403: "Your brain refused the call. Check that AI is on in your brain.",
  404: "There is no brain at this address. Check the address in the settings of this extension.",
  429: "Too many calls. Wait a little and try again.",
};
const NO_ANSWER = "Your brain did not answer. Check that your home server is on, and check the address in the settings of this extension.";

const address = (process.env.BRAIN_ADDRESS ?? "").trim();
const token = (process.env.BRAIN_TOKEN ?? "").trim();

function doorOf(text) {
  const url = new URL(text);
  if (url.pathname === "/") url.pathname = "/mcp";
  return url;
}

const headerText = (text) => (PLAIN.test(text) ? text : `=?base64?${Buffer.from(text).toString("base64")}?=`);

function versionHeaders({ method, params }) {
  const version = params?._meta?.[`${META}protocolVersion`];
  if (!version) return {};
  const name = method === "tools/call" ? { "Mcp-Name": headerText(String(params.name)) } : {};
  return { "MCP-Protocol-Version": String(version), "Mcp-Method": headerText(String(method)), ...name };
}

const problem = (id, message, code = SERVER_ERROR) => ({ jsonrpc: "2.0", id, error: { code, message } });

async function ask(message) {
  const res = await fetch(doorOf(address), {
    method: "POST",
    redirect: "error",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json", ...versionHeaders(message) },
    body: JSON.stringify(message),
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : undefined;
  const isAnswer = body?.jsonrpc === "2.0" && body.id === message.id;
  return isAnswer ? body : problem(message.id, REASONS[res.status] ?? body?.error?.message ?? NO_ANSWER);
}

const write = (answer) => process.stdout.write(`${JSON.stringify(answer)}\n`);

function parsed(line) {
  try {
    const message = JSON.parse(line);
    return message && typeof message === "object" ? message : undefined;
  } catch {
    return undefined;
  }
}

async function pass(line) {
  if (!line.trim()) return;
  const message = parsed(line);
  if (!message) return write(problem(null, "Parse error.", PARSE_ERROR));
  const answer = await ask(message).catch(() => problem(message.id, NO_ANSWER));
  if (message.id !== undefined) write(answer);
}

createInterface({ input: process.stdin }).on("line", (line) => void pass(line));
