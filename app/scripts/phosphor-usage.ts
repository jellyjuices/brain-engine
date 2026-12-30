import { parseSync } from "vite";

export const BARREL = "@/components/icons/phosphor/index.ts";
export const ALL_WEIGHTS = ["bold", "duotone", "fill", "light", "regular", "thin"] as const;
export type Weight = (typeof ALL_WEIGHTS)[number];
const DEFAULT_WEIGHT: Weight = "regular";

type Usage = {
  drawn: Map<string, Set<Weight>>;
  passed: Set<string>;
  loose: Set<Weight>;
};

type Node = { type: string; [key: string]: unknown };
type FileScan = { usage: Usage; locals: Map<string, string>; read: Set<Node> };

const WRAPPER = "Icon";
const BARREL_END = "icons/phosphor/index.ts";
const TYPE_NAMES = new Set(["Icon", "IconProps", "IconWeight"]);
const WEIGHT_NAME = /weight$/i;
const WRAPPING = new Set(["JSXExpressionContainer", "ParenthesizedExpression"]);
const MAY_MATTER = /weight|icons\/phosphor/i;
const NAMED_VALUE: Record<string, [string, string]> = {
  JSXAttribute: ["name", "value"],
  Property: ["key", "value"],
  TSPropertySignature: ["key", "typeAnnotation"],
  AssignmentPattern: ["left", "right"],
  VariableDeclarator: ["id", "init"],
};

export function emptyUsage(): Usage {
  return { drawn: new Map(), passed: new Set(), loose: new Set() };
}

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && typeof (value as Node).type === "string";
}

function isWeight(value: unknown): value is Weight {
  return ALL_WEIGHTS.includes(value as Weight);
}

function childrenOf(node: Node): Node[] {
  return Object.values(node).flatMap((value) =>
    Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : [],
  );
}

function nameOf(node: unknown): string {
  return isNode(node) && typeof node.name === "string" ? node.name : "";
}

function literalsIn(node: unknown, found: Weight[] = []): Weight[] {
  if (!isNode(node)) return found;
  if (node.type === "Literal" && isWeight(node.value)) found.push(node.value);
  for (const child of childrenOf(node)) literalsIn(child, found);
  return found;
}

function bothWeights(choice: Node): Weight[] | null {
  const yes = exactWeights(choice.consequent);
  const no = exactWeights(choice.alternate);
  return yes && no ? [...yes, ...no] : null;
}

function leafWeights(leaf: Node): Weight[] | null {
  if (leaf.type === "Literal" && isWeight(leaf.value)) return [leaf.value];
  return leaf.type === "Identifier" && leaf.name === "undefined" ? [DEFAULT_WEIGHT] : null;
}

function exactWeights(value: unknown): Weight[] | null {
  if (!isNode(value)) return null;
  if (WRAPPING.has(value.type)) return exactWeights(value.expression);
  return value.type === "ConditionalExpression" ? bothWeights(value) : leafWeights(value);
}

function weightAttribute(attributes: Node[]): Node | undefined {
  return attributes.find((a) => a.type === "JSXAttribute" && nameOf(a.name) === "weight");
}

function elementWeights(attributes: Node[]): Weight[] | null {
  if (attributes.some((a) => a.type === "JSXSpreadAttribute")) return null;
  const weight = weightAttribute(attributes);
  return weight ? exactWeights(weight.value) : [DEFAULT_WEIGHT];
}

function importedIcons(program: Node): Map<string, string> {
  const locals = new Map<string, string>();
  for (const statement of program.body as Node[]) {
    if (statement.type !== "ImportDeclaration" || statement.importKind === "type") continue;
    if (!String((statement.source as Node).value).endsWith(BARREL_END)) continue;
    for (const specifier of statement.specifiers as Node[]) {
      const imported = nameOf(specifier.imported);
      if (specifier.importKind === "type" || TYPE_NAMES.has(imported) || !imported) continue;
      locals.set(nameOf(specifier.local), imported);
    }
  }
  return locals;
}

function wrappedIcon(tag: string, attributes: Node[], scan: FileScan): string | undefined {
  if (tag !== WRAPPER || scan.locals.has(WRAPPER)) return undefined;
  const icon = attributes.find((a) => a.type === "JSXAttribute" && nameOf(a.name) === "icon");
  const held = isNode(icon?.value) ? icon.value.expression : undefined;
  const name = scan.locals.get(nameOf(held));
  if (name && isNode(held)) scan.read.add(held);
  return name;
}

function readElement(element: Node, scan: FileScan): void {
  const attributes = element.attributes as Node[];
  const tag = nameOf(element.name);
  const icon = scan.locals.get(tag) ?? wrappedIcon(tag, attributes, scan);
  if (!icon) return;
  const weights = elementWeights(attributes);
  if (!weights) {
    scan.usage.passed.add(icon);
    return;
  }
  const weight = weightAttribute(attributes);
  if (weight) scan.read.add(weight);
  for (const one of weights) scan.usage.drawn.get(icon)?.add(one);
}

function readLoose(node: Node, scan: FileScan): void {
  const fields = NAMED_VALUE[node.type];
  if (!fields || scan.read.has(node) || !WEIGHT_NAME.test(nameOf(node[fields[0]]))) return;
  for (const weight of literalsIn(node[fields[1]])) scan.usage.loose.add(weight);
}

function visit(node: Node, scan: FileScan): void {
  if (node.type === "ImportDeclaration") return;
  if (node.type === "JSXOpeningElement") readElement(node, scan);
  readLoose(node, scan);
  const passed =
    node.type === "Identifier" && !scan.read.has(node) && scan.locals.get(nameOf(node));
  if (passed) scan.usage.passed.add(passed);
  for (const child of childrenOf(node)) visit(child, scan);
}

export function scanSource(file: string, text: string, usage: Usage): void {
  if (!MAY_MATTER.test(text)) return;
  const program = parseSync(file, text).program as unknown as Node;
  const locals = importedIcons(program);
  for (const name of locals.values()) usage.drawn.set(name, usage.drawn.get(name) ?? new Set());
  visit(program, { usage, locals, read: new Set() });
}

export function weightsByIcon(usage: Usage): Map<string, Weight[]> {
  const byIcon = new Map<string, Weight[]>();
  for (const name of [...usage.drawn.keys()].sort()) {
    const kept = new Set(usage.drawn.get(name));
    if (usage.passed.has(name)) for (const weight of usage.loose) kept.add(weight);
    if (usage.passed.has(name) || kept.size === 0) kept.add(DEFAULT_WEIGHT);
    byIcon.set(
      name,
      ALL_WEIGHTS.filter((weight) => kept.has(weight)),
    );
  }
  return byIcon;
}
