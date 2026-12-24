import { test } from "node:test";
import assert from "node:assert/strict";
import { fits } from "../src/helper/guard.ts";
import { ENRICH_SYSTEM } from "../src/helper/enrich-ask.ts";
import { questionsSchema, questionsSystem } from "../src/helper/questions-ask.ts";
import { shapeRule } from "../src/helper/shape.ts";
import { SPLIT_SYSTEM } from "../src/helper/split-ask.ts";
import { SUMMARY_SCHEMA, SUMMARY_SYSTEM } from "../src/helper/summary-ask.ts";

const str = { type: "string" };
const SPLIT = {
  type: "object",
  properties: {
    items: { type: "array", items: { type: "object", properties: { kind: { type: "string", enum: ["todo", "fact"] }, text: str, when: str, check: { type: "boolean" } }, required: ["kind", "text", "check"], additionalProperties: false } },
    count: { type: "integer" },
  },
  required: ["items", "count"],
  additionalProperties: false,
};

const exampleIn = (rule: string) => JSON.parse(rule.split("\n").at(-1)!) as Record<string, unknown>;

test("the shape rule shows an example with the required keys only, never the schema", () => {
  const rule = shapeRule(SPLIT);
  assert.deepEqual([exampleIn(rule), /"type"|"properties"|"required"/.test(rule)], [{ items: [{ kind: "todo | fact", text: "...", check: false }], count: 0 }, false]);
});

test("the shape rule names the count of top keys, the empty list form and the optional keys", () => {
  assert.match(shapeRule(SPLIT), /Always write all 2 top keys, and write a list with nothing in it as \[\]\. Add another key to an item \("when"\) only when a rule above asks for it, and never with an empty value\./);
});

test("the shape rule for a schema with no optional key says nothing about more keys", () => {
  const rule = shapeRule({ type: "object", properties: { answer: str }, required: ["answer"], additionalProperties: false });
  assert.deepEqual([exampleIn(rule), rule.includes("Add another key")], [{ answer: "..." }, false]);
});

const QUESTIONS = questionsSchema(["story", "now"]);
const PROMPTS = [
  { name: "split", system: SPLIT_SYSTEM, keys: ["items", "care"] },
  { name: "enrich", system: ENRICH_SYSTEM, keys: ["facts"] },
  { name: "questions", system: questionsSystem(QUESTIONS), keys: ["questions"] },
];

for (const p of PROMPTS) {
  test(`the ${p.name} prompt ends with the example shape and holds no raw schema`, () => {
    assert.deepEqual([Object.keys(exampleIn(p.system)), p.system.includes('"additionalProperties"')], [p.keys, false]);
  });
}

test("the intake summary prompt ends with the example shape and holds no raw schema", () => {
  const example = exampleIn(SUMMARY_SYSTEM);
  assert.deepEqual([Object.keys(example), SUMMARY_SYSTEM.includes(JSON.stringify(SUMMARY_SCHEMA)), SUMMARY_SYSTEM.includes('"additionalProperties"')], [["todos", "facts", "notes", "questions", "goal_ideas", "care"], false, false]);
});

test("an answer that fills the intake summary example with real text and empty lists fits the schema", () => {
  const filled = { todos: [{ text: "Buy cedar boards", into: "projects/garden-shed.md", check: false, from: "buy cedar boards" }], facts: [], notes: [], questions: [], goal_ideas: [], care: false };
  assert.equal(fits(filled, SUMMARY_SCHEMA), true);
});
