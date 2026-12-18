import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const FILE = process.env.DECISIONS_FILE ?? "docs/ai-decisions.json";
const RANKS = ["high", "medium", "low"];
const TEXT = ["by", "area", "decision", "why"];
const OWNER = { why: "The owner said so.", rank: "medium" };
const FIELDS = ["id", "date", "by", "area", "decision", "why", "rank", "told_owner", "links"];

function load() {
  return JSON.parse(readFileSync(FILE, "utf8"));
}

async function save(data) {
  let text = `${JSON.stringify(data, null, 2)}\n`;
  try {
    const prettier = await import("prettier");
    const config = await prettier.resolveConfig(join(process.cwd(), "docs", "ai-decisions.json"));
    text = await prettier.format(text, { ...config, parser: "json" });
  } catch {}
  writeFileSync(FILE, text);
}

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function line(entry) {
  return `${entry.id} ${entry.date} ${entry.rank} [${entry.area}] ${entry.decision}`;
}

const hasText = (value) => typeof value === "string" && value.trim() !== "";

const RULES = [
  [(entry) => FIELDS.every((field) => field in entry), "a field is missing"],
  [(entry) => /^\d{4}-\d{2}-\d{2}$/.test(String(entry.date)), "date must be YYYY-MM-DD"],
  [(entry) => RANKS.includes(entry.rank), "rank must be high, medium or low"],
  [(entry) => typeof entry.told_owner === "boolean", "told_owner must be true or false"],
  [(entry) => Array.isArray(entry.links), "links must be a list"],
  [(entry) => TEXT.every((field) => hasText(entry[field])), "by, area, decision and why need text"],
];

function idsGoUp(entry, index, entries) {
  return Number.isInteger(entry.id) && (index === 0 || entry.id > entries[index - 1].id);
}

function problems(data) {
  if (!Array.isArray(data.decisions)) return ["decisions is not a list"];
  return data.decisions.flatMap((entry, index, entries) =>
    [...RULES, [() => idsGoUp(entry, index, entries), "id must go up by whole numbers"]]
      .filter(([ok]) => !ok(entry))
      .map(([, message]) => `entry ${entry.id}: ${message}`),
  );
}

function fail(message) {
  console.error(`decision: ${message}`);
  process.exit(1);
}

const OPTIONS = Object.fromEntries(
  [...TEXT, "rank", "links"].map((key) => [key, { type: "string", default: "" }]),
);

function withOwnerDefaults(values) {
  return { ...values, why: values.why || OWNER.why, rank: values.rank || OWNER.rank };
}

function requireFields(filled) {
  const missing = TEXT.concat("rank").filter((key) => !filled[key]);
  if (missing.length > 0) fail(`missing --${missing.join(", --")}`);
  return filled;
}

function fieldsFrom(argv, owner) {
  const { values } = parseArgs({ args: argv, options: OPTIONS });
  return requireFields(owner ? withOwnerDefaults(values) : values);
}

async function add(argv, owner) {
  const fields = fieldsFrom(argv, owner);
  const data = load();
  const entry = {
    ...fields,
    id: Math.max(0, ...data.decisions.map((old) => old.id)) + 1,
    date: today(),
    by: owner ? `Owner, written down by ${fields.by}` : fields.by,
    told_owner: owner,
    links: fields.links
      .split(",")
      .map((link) => link.trim())
      .filter(Boolean),
  };
  data.decisions.push(Object.fromEntries(FIELDS.map((field) => [field, entry[field]])));
  const found = problems(data);
  if (found.length > 0) fail(found.join("\n"));
  await save(data);
  console.log(`Added: ${line(entry)}`);
}

const [command, ...rest] = process.argv.slice(2);
const data = command === "add" || command === "owner" ? null : load();

switch (command) {
  case "add":
  case "owner":
    await add(rest, command === "owner");
    break;
  case "last": {
    const count = Number(rest[0] ?? 5);
    for (const entry of data.decisions.slice(-count)) console.log(line(entry));
    break;
  }
  case "untold": {
    const untold = data.decisions.filter((entry) => entry.rank === "high" && !entry.told_owner);
    for (const entry of untold) console.log(line(entry));
    if (untold.length === 0) console.log("No high decisions to tell the owner.");
    break;
  }
  case "told": {
    const untold = data.decisions.filter((entry) => entry.rank === "high" && !entry.told_owner);
    for (const entry of untold) entry.told_owner = true;
    if (untold.length > 0) await save(data);
    console.log(`Marked ${untold.length} high decisions as told.`);
    break;
  }
  case "check": {
    const found = problems(data);
    if (found.length > 0) fail(found.join("\n"));
    console.log(`decision: ${data.decisions.length} entries are well formed.`);
    break;
  }
  default:
    fail("use add, owner, last, untold, told or check");
}
