import { DEFAULT_ROUTE, go, HOME, routeSnapshot } from "@/lib/platform/router.ts";

export function todoHref(ref: string): string {
  return `${HOME}?${new URLSearchParams({ open: ref })}`;
}

export function keepTodoOpen(was: string, now: string): void {
  const { name, params } = routeSnapshot();
  if (name === DEFAULT_ROUTE && params.get("open") === was) go(todoHref(now), true);
}
