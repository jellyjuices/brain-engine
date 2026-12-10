import { beforeEach, describe, expect, it } from "vitest";
import {
  addPending,
  dropPending,
  pendingSubjects,
  resetPending,
} from "@/lib/notes/pending-subjects.ts";

beforeEach(resetPending);

describe("pending subjects", () => {
  it("lists a made subject once, whatever the case or spacing", () => {
    addPending({ type: "Topic", name: "Fanfiction" });
    addPending({ type: "Topic", name: "  fanfiction " });
    expect(pendingSubjects()).toEqual([{ type: "Topic", name: "Fanfiction" }]);
  });

  it("treats a helper proposal and a made subject of the same name as one", () => {
    addPending({ type: "Topic", name: "Fanfiction" });
    const all = pendingSubjects([
      { type: "Topic", name: "FANFICTION" },
      { type: "Project", name: "Fanfiction" },
    ]);
    expect(all).toEqual([
      { type: "Topic", name: "Fanfiction" },
      { type: "Project", name: "Fanfiction" },
    ]);
  });

  it("drops a subject once it is stored", () => {
    addPending({ type: "Topic", name: "Fanfiction" });
    dropPending([{ type: "Topic", name: "fanfiction" }]);
    expect(pendingSubjects()).toEqual([]);
  });
});
