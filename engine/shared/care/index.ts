const CARE_WORDS = [
  "kill myself",
  "killing myself",
  "end my life",
  "ending my life",
  "take my own life",
  "suicide",
  "suicidal",
  "want to die",
  "wanna die",
  "self-harm",
  "self harm",
  "hurt myself",
  "hurting myself",
  "cut myself",
  "cutting myself",
  "no reason to live",
  "don't want to live",
  "do not want to live",
  "don't want to be here anymore",
  "better off dead",
  "better off without me",
];

const CALM_AFTER = [
  "cut myself some slack",
  "cutting myself some slack",
  "cut myself a break",
  "cutting myself a break",
];

const plain = (text: string) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");

const escaped = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const CARE_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${CARE_WORDS.map(escaped).join("|")})(?![\\p{L}\\p{N}])`,
  "u",
);

export function needsCare(...texts: (string | undefined)[]): boolean {
  let said = plain(texts.filter(Boolean).join(" "));
  for (const calm of CALM_AFTER) said = said.split(calm).join(" ");
  return CARE_PATTERN.test(said);
}
