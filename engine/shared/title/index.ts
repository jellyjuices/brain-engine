const TITLE_WORDS = 6;
const TITLE_MAX = 60;

export function titleFrom(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).slice(0, TITLE_WORDS);
  let title = words.join(" ");
  if (title.length > TITLE_MAX) title = title.slice(0, title.lastIndexOf(" ", TITLE_MAX) > 0 ? title.lastIndexOf(" ", TITLE_MAX) : TITLE_MAX);
  return title.replace(/[\p{P}\p{S}\s]+$/u, "") || "Journal";
}
