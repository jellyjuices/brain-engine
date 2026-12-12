import type { Schema } from "./guard.ts";

interface Node {
  type?: string;
  enum?: unknown[];
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
}

const SCALAR_EXAMPLES = new Map<string, unknown>([
  ["boolean", false],
  ["integer", 0],
  ["number", 0],
]);

function objectExample(node: Node): Record<string, unknown> {
  const required = new Set(node.required ?? []);
  return Object.fromEntries(Object.entries(node.properties ?? {}).flatMap(([key, value]) => (required.has(key) ? [[key, exampleOf(value)]] : [])));
}

function exampleOf(schema: Schema): unknown {
  const node = schema as Node;
  if (Array.isArray(node.enum)) return node.enum.join(" | ");
  if (node.type === "object") return objectExample(node);
  if (node.type === "array") return node.items ? [exampleOf(node.items)] : [];
  return SCALAR_EXAMPLES.get(node.type ?? "") ?? "...";
}

function optionalKeys(schema: Schema): string[] {
  const node = schema as Node;
  if (node.type === "array") return node.items ? optionalKeys(node.items) : [];
  if (node.type !== "object") return [];
  const required = new Set(node.required ?? []);
  const own = Object.keys(node.properties ?? {}).filter((key) => !required.has(key));
  return [...new Set([...own, ...Object.values(node.properties ?? {}).flatMap(optionalKeys)])];
}

export function shapeRule(schema: Schema): string {
  const top = ((schema as Node).required ?? []).length;
  const optional = optionalKeys(schema);
  const extra = optional.length ? ` Add another key to an item (${optional.map((key) => `"${key}"`).join(", ")}) only when a rule above asks for it, and never with an empty value.` : "";
  const rule = `- Answer with JSON only. Use exactly these keys. This example shows the shape, with "..." where your text goes. Always write all ${top} top keys, and write a list with nothing in it as [].${extra}`;
  return `${rule}\n${JSON.stringify(exampleOf(schema))}`;
}
