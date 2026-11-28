export type KinRole = "partner" | "parent" | "child" | "sibling";

type Words = { he: string; she: string; they: string };

export const KIN_WORDS: Record<KinRole, Words> = {
  partner: { he: "husband", she: "wife", they: "partner" },
  parent: { he: "father", she: "mother", they: "parent" },
  child: { he: "son", she: "daughter", they: "child" },
  sibling: { he: "brother", she: "sister", they: "sibling" },
};

const OLD_WORDS: Record<string, KinRole> = {
  spouse: "partner",
  girlfriend: "partner",
  boyfriend: "partner",
  fiance: "partner",
  fiancee: "partner",
  "fiancé": "partner",
  "fiancée": "partner",
  dad: "parent",
  mom: "parent",
  mum: "parent",
  kid: "child",
};

const INVERSE: Record<KinRole, KinRole> = { partner: "partner", parent: "child", child: "parent", sibling: "sibling" };

function lookup(): Map<string, KinRole> {
  const map = new Map<string, KinRole>(Object.entries(OLD_WORDS));
  for (const [role, words] of Object.entries(KIN_WORDS) as [KinRole, Words][])
    for (const word of Object.values(words)) map.set(word, role);
  return map;
}

const BY_WORD = lookup();

export function kinRole(word: string): KinRole | undefined {
  return BY_WORD.get(word.trim().toLowerCase().replace(/^(his|her|their|my)\s+/, ""));
}

function pronounKey(pronouns: string): keyof Words {
  const first = pronouns.trim().toLowerCase().split(/[/\s,]/)[0];
  return first === "he" ? "he" : first === "she" ? "she" : "they";
}

export function kinWord(role: KinRole, pronouns: string): string {
  return KIN_WORDS[role][pronounKey(pronouns)];
}

export function shownKinWord(direction: "out" | "in", word: string, pronouns: unknown): string {
  const role = kinRole(word);
  if (!role) return word;
  return kinWord(direction === "in" ? INVERSE[role] : role, typeof pronouns === "string" ? pronouns : "");
}
