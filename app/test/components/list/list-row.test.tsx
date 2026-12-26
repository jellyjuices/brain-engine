import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { deviceLook } from "@/lib/notes/kinds.ts";

afterEach(cleanup);

const cases = [
  { name: "a checked row is pressed", checked: true, pressed: "true" },
  { name: "an unchecked row is not pressed", checked: false, pressed: "false" },
  { name: "a plain row has no pressed state", checked: undefined, pressed: null },
];

const states = [
  { state: "busy", sub: "Deleting", word: copy.states.stepBusy },
  { state: "failed", sub: "The delete did not work", word: copy.states.problem },
] as const;

describe("Row state", () => {
  it.each(states)("a $state row shows its mark in place of the shape", ({ state, sub, word }) => {
    const { container } = render(
      <ListRow {...deviceLook("laptop")} state={state} title="Work laptop" sub={sub} />,
    );
    expect(screen.getByRole("img", { name: word })).toBeVisible();
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(container.querySelector("[style*='clip-path']")).toBeNull();
  });
});

describe("Row checked", () => {
  it.each(cases)("$name", ({ checked, pressed }) => {
    render(
      <ListRow title="Break it up into to-dos and notes" checked={checked} onClick={() => {}} />,
    );
    const row = screen.getByRole("button", { name: "Break it up into to-dos and notes" });
    expect(row.getAttribute("aria-pressed")).toBe(pressed);
  });
});

describe("Row current", () => {
  it("tells which row's page is open", () => {
    render(
      <>
        <ListRow title="Home server" current onClick={() => {}} />
        <ListRow title="Your devices" onClick={() => {}} />
      </>,
    );
    const open = screen.getAllByRole("button", { current: "page" });
    expect(open.map((row) => row.textContent)).toEqual(["Home server"]);
  });
});
