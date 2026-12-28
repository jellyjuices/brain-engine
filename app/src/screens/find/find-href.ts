export function findHref(q: string, open?: string): string {
  if (!q && !open) return "/find";
  return `/find?${new URLSearchParams({ q, ...(open && { open }) })}`;
}
