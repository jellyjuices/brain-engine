import type { Route, ScreenName } from "@/lib/platform/router.ts";

type TabBarRule = "show" | "hide" | "hide-when-editing";

export const TAB_BAR_RULES: Record<ScreenName, TabBarRule> = {
  todos: "show",
  goals: "show",
  goal: "show",
  today: "show",
  find: "show",
  journal: "show",
  brain: "show",
  settings: "show",
  inbox: "show",
  report: "show",
  unsynced: "show",
  care: "show",
  note: "hide-when-editing",
  add: "hide",
  "goal-todos": "hide",
  intake: "hide",
  build: "hide",
  resource: "hide",
  check: "hide",
  timeline: "show",
  ask: "show",
};

export function showsTabBar(route: Route): boolean {
  const rule = TAB_BAR_RULES[route.name];
  if (rule === "hide-when-editing") return !route.params.has("edit");
  return rule === "show";
}
