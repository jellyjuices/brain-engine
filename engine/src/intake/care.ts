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

const plain = (text: string) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");

export function needsCare(...texts: (string | undefined)[]): boolean {
  const said = plain(texts.filter(Boolean).join(" "));
  return CARE_WORDS.some((w) => said.includes(w));
}
