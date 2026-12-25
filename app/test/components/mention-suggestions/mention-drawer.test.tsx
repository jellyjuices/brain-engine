import { useRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { pickLink } from "@/lib/notes/pick-link.ts";
import { note } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const NOTES = [
  note("people/mika-laine.md", "", { type: "Person", title: "Mika Laine" }),
  note("projects/kitchen-reno.md", "", { type: "Project", title: "Kitchen reno" }),
];

function Editor({ notes }: { notes: StoredNote[] }) {
  const box = useRef<HTMLDivElement>(null);
  const words = useLiveText({
    box,
    from: "journal/walk.md",
    blocks: "note",
    tags: [],
    setTags: () => {},
    pick: pickLink,
    notes,
  });
  return (
    <>
      <AddInput ref={box} words={{ label: "Entry", hint: "" }} {...words.events} />
      <MentionDrawer mentions={words.mentions} />
    </>
  );
}

afterEach(cleanup);

it("an editor with its own notes suggests them after @ while the store is locked", async () => {
  render(<Editor notes={NOTES} />);
  typeInto(screen.getByRole("textbox", { name: "Entry" }), "Lunch with @Mik");
  expect(await screen.findByText("Mika Laine")).toBeInTheDocument();
  expect(screen.queryByText("Kitchen reno")).toBeNull();
});
