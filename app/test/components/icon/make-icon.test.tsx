import { createElement } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeIcon } from "@/components/icon/make-icon.ts";

const BOLD_PATH = "M232,128a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16H224A8,8,0,0,1,232,128Z";
const MinusIcon = makeIcon("MinusIcon", [["bold", createElement("path", { d: BOLD_PATH })]]);

describe("an icon that keeps only some weights", () => {
  it("draws a weight it kept", () => {
    const { container } = render(<MinusIcon weight="bold" />);

    expect(container.querySelector("svg path")?.getAttribute("d")).toBe(BOLD_PATH);
  });

  it("stops in dev with the icon, the weight and the command when the weight was not kept", () => {
    expect(() => render(<MinusIcon />)).toThrow(
      "MinusIcon has no regular weight in this build. Run: npm run icons",
    );
  });
});
