export function goalsHref(path: string): string {
  return `/goals/${path.split("/").map(encodeURIComponent).join("/")}`;
}
