// @vitest-environment node
import { describe, expect, it } from "vitest";
import { findPartner } from "@/lib/notes/facts.ts";
import { cardRelations } from "@/lib/notes/card-parts.ts";
import { kinRole, kinWord } from "@shared/kin/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { note } from "../../helpers.ts";

function person(slug: string, pronouns: string, body: string) {
  return note(`people/${slug}.md`, body, { title: slug, type: "Person", meta: { pronouns } });
}

function scopeFor(n: StoredNote, live: StoredNote[]) {
  const byPath = new Map<string, StoredNote>(live.map((x) => [x.path, x]));
  return { n, byPath, live, linking: [], close: [] };
}

const rory = person("rory", "she/her", "# People\n\n- [Theo](theo.md) · husband\n");
const theo = person("theo", "he/him", "# Summary\n\nLikes boats.\n");
const notes = [rory, theo];

describe("kin words", () => {
  it("maps old words to a role and picks the word from the pronouns", () => {
    expect(kinRole("her husband")).toBe("partner");
    expect(kinRole("Mom")).toBe("parent");
    expect(kinRole("co-founder")).toBeUndefined();
    expect(kinWord("partner", "she/her")).toBe("wife");
    expect(kinWord("partner", "he/him")).toBe("husband");
    expect(kinWord("partner", "they/them")).toBe("partner");
    expect(kinWord("parent", "")).toBe("parent");
    expect(kinWord("child", "he/him")).toBe("son");
    expect(kinWord("sibling", "she/her")).toBe("sister");
  });

  it("shows wife on his page and husband on hers", () => {
    expect(findPartner(theo, notes)).toMatchObject({ name: "rory", role: "wife" });
    expect(findPartner(rory, notes)).toMatchObject({ name: "Theo", role: "husband" });
  });

  it("names a partner line by role when pronouns are unknown", () => {
    const sam = person("sam", "", "");
    const ash = person("ash", "she/her", "# People\n\n- [Sam](sam.md) · wife\n");
    expect(findPartner(ash, [ash, sam])).toMatchObject({ role: "partner" });
  });

  it("names a partner who has no note of their own", () => {
    const ash = person("ash", "she/her", "# People\n\n- Sam Sample · wife · since 2020\n");
    expect(findPartner(ash, [ash])).toEqual({ name: "Sam Sample", role: "partner" });
  });

  it("does not take a friend or a line with no role for a partner", () => {
    const ash = person(
      "ash",
      "she/her",
      "# People\n\n- [Theo](theo.md)\n- [Pat](pat.md) · friend\n",
    );
    expect(findPartner(ash, [ash])).toBeNull();
  });

  it("flips parent and child on the card", () => {
    const kid = person("kid", "he/him", "# People\n\n- [Pat](pat.md) · mom\n");
    const pat = person("pat", "she/her", "");
    expect(cardRelations(scopeFor(kid, [kid, pat])).map((r) => r.role)).toEqual(["mother"]);
    expect(cardRelations(scopeFor(pat, [kid, pat])).map((r) => r.role)).toEqual(["son"]);
  });
});
