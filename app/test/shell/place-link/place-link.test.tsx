import { render } from "@testing-library/react";
import { MagnifyingGlassIcon, TargetIcon, type IconWeight } from "@phosphor-icons/react";
import { afterEach, describe, expect, it } from "vitest";
import { PlaceLink } from "@/shell/place-link/place-link.tsx";
import { FIND, GOALS, type Place } from "@/shell/places.ts";

function glyph(Icon: typeof TargetIcon, weight: IconWeight) {
  return render(<Icon weight={weight} />).container.querySelector("svg")!.innerHTML;
}

function tabGlyph(place: Place, url: string) {
  history.replaceState(null, "", url);
  return render(<PlaceLink place={place} variant="tab" />).container.querySelector("svg")!
    .innerHTML;
}

afterEach(() => history.replaceState(null, "", "/"));

describe("tab icons", () => {
  it.each([
    ["Goals on its own screen is filled", GOALS, "/goals", TargetIcon, "fill"],
    ["Goals on another screen is regular", GOALS, "/find", TargetIcon, "regular"],
    ["Find on its own screen is bold, not filled", FIND, "/find", MagnifyingGlassIcon, "bold"],
  ] as const)("%s", (_name, place, url, Icon, weight) => {
    const shown = tabGlyph(place, url);

    expect(shown).toBe(glyph(Icon, weight));
  });
});
