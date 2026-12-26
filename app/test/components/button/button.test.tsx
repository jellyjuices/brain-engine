import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "@/components/button/button.tsx";

afterEach(cleanup);

describe("Button busyLabel", () => {
  it("takes the busy label as its name and is disabled while it is busy", () => {
    render(
      <Button busy busyLabel="Putting your brain online">
        Put my brain online
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Putting your brain online" })).toBeDisabled();
  });

  it("keeps its word as its name when it is not busy", () => {
    render(<Button busyLabel="Putting your brain online">Put my brain online</Button>);
    expect(screen.getByRole("button", { name: "Put my brain online" })).toBeEnabled();
  });
});
