import type { ListItem } from "@/lib/notes/markdown.ts";

export interface ListNode {
  item: ListItem;
  children: ListNode[];
}

type ListRun =
  { kind: "check"; item: ListItem } | { kind: "list"; ordered: boolean; nodes: ListNode[] };

export type IsRow = (item: ListItem) => boolean;

function noRows(): boolean {
  return false;
}

function nest(stack: ListNode[], nodes: ListNode[], node: ListNode) {
  while (stack.length > 1 && stack[stack.length - 1]!.item.level >= node.item.level) stack.pop();
  const parent = stack[stack.length - 1]!;
  if (node.item.level > parent.item.level) parent.children.push(node);
  else nodes.push(node);
  stack.push(node);
}

function listRuns(items: ListItem[], isRow: IsRow): ListRun[] {
  const runs: ListRun[] = [];
  let stack: ListNode[] = [];
  for (const item of items) {
    const last = runs[runs.length - 1];
    const node: ListNode = { item, children: [] };
    if (item.checked !== undefined || isRow(item)) {
      runs.push({ kind: "check", item });
      stack = [];
    } else if (!stack.length || last?.kind !== "list") {
      runs.push({ kind: "list", ordered: item.ordered, nodes: [node] });
      stack = [node];
    } else nest(stack, last.nodes, node);
  }
  return runs;
}

export type CheckGroup =
  { kind: "checks"; items: ListItem[] } | { kind: "list"; ordered: boolean; nodes: ListNode[] };

export function checkGroups(items: ListItem[], isRow: IsRow = noRows): CheckGroup[] {
  const groups: CheckGroup[] = [];
  for (const run of listRuns(items, isRow)) {
    const last = groups[groups.length - 1];
    if (run.kind === "list") groups.push(run);
    else if (last?.kind === "checks") last.items.push(run.item);
    else groups.push({ kind: "checks", items: [run.item] });
  }
  return groups;
}
