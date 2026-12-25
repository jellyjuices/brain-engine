import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import styles from "@/components/sheet/sheet-actions.module.css";

afterEach(cleanup);

const cases = [
  { layout: "one line", inline: true },
  { layout: "a stack", inline: false },
];

describe("SheetActions", () => {
  it.each(cases)("puts Skip and Next in $layout when inline is $inline", ({ inline }) => {
    render(
      <SheetActions inline={inline}>
        <Button variant="outlined">Skip</Button>
        <Button>Next</Button>
      </SheetActions>,
    );
    const row = screen.getByRole("button", { name: "Next" }).parentElement;
    expect(row?.classList.contains(styles.inline!)).toBe(inline);
  });
});
