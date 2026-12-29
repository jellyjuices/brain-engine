import type { Route, ScreenName } from "@/lib/platform/router.ts";
import { isFolder } from "@/screens/brain/folders.ts";

type TabBarRule = "show" | "hide";

const TAB_BAR_RULES: Record<ScreenName, TabBarRule> = {
  todos: "show",
  goals: "show",
  find: "show",
  brain: "show",
  goal: "hide",
  journal: "hide",
  settings: "hide",
  inbox: "hide",
  report: "hide",
  unsynced: "hide",
  care: "hide",
  note: "hide",
  add: "hide",
  intake: "hide",
  build: "hide",
  resource: "hide",
  check: "hide",
  timeline: "hide",
  ask: "hide",
  setup: "hide",
};

const PINNED_BOTTOM: ReadonlySet<ScreenName> = new Set([
  "journal",
  "ask",
  "build",
  "check",
  "intake",
  "resource",
  "setup",
]);

function isInnerPage({ name, rest }: Route): boolean {
  if (name === "goals") return rest !== "";
  return name === "brain" && (rest === "archive" || rest === "wins" || isFolder(rest));
}

export function showsTabBar(route: Route): boolean {
  return TAB_BAR_RULES[route.name] === "show" && !isInnerPage(route);
}

export function isEditPage({ name, params }: Route): boolean {
  return (name === "note" || name === "goal") && params.has("edit");
}

export function hasBottomBar(route: Route): boolean {
  return showsTabBar(route) || isEditPage(route) || PINNED_BOTTOM.has(route.name);
}
