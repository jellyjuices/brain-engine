// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BARREL, emptyUsage, scanSource, weightsByIcon } from "../../scripts/phosphor-usage.ts";

function kept(...sources: string[]) {
  const usage = emptyUsage();
  sources.forEach((text, index) => scanSource(`file-${index}.tsx`, text, usage));
  return Object.fromEntries(weightsByIcon(usage));
}

function withIcons(names: string, body: string) {
  return `import { ${names} } from "${BARREL}";\n${body}`;
}

describe("the icon weights the build keeps", () => {
  it("keeps only the weights a tag asks for", () => {
    const found = kept(
      withIcons(
        "CheckIcon, ScanIcon, XIcon, type Icon",
        `export function A({ late }: { late: boolean; icon: Icon }) {
          return <p><CheckIcon /><ScanIcon weight="thin" /><XIcon weight={late ? "bold" : "regular"} /></p>;
        }`,
      ),
    );
    expect(found).toEqual({
      CheckIcon: ["regular"],
      ScanIcon: ["thin"],
      XIcon: ["bold", "regular"],
    });
  });

  it("reads the weight on the Icon part that draws a named icon", () => {
    const found = kept(
      withIcons(
        "TimerIcon, WarningIcon",
        `export function A({ on }: { on: boolean }) {
          return <p><Icon icon={TimerIcon} weight="bold" /><Icon icon={WarningIcon} weight={on ? "fill" : undefined} /></p>;
        }`,
      ),
    );
    expect(found).toEqual({ TimerIcon: ["bold"], WarningIcon: ["fill", "regular"] });
  });

  it("keeps regular and every weight a wrapper part can draw for an icon passed as a value", () => {
    const found = kept(
      withIcons(
        "GearIcon, HouseIcon",
        `export const places = [{ icon: HouseIcon, currentWeight: "bold" }];
        export function A() { return <IconButton icon={GearIcon} label="Settings" />; }`,
      ),
      `export function PlaceLink({ place, current }) {
        return <Icon icon={place.icon} weight={current ? (place.currentWeight ?? "fill") : undefined} />;
      }`,
    );
    expect(found).toEqual({
      GearIcon: ["bold", "fill", "regular"],
      HouseIcon: ["bold", "fill", "regular"],
    });
  });

  it("treats a weight it cannot read as a passed icon", () => {
    const found = kept(
      withIcons(
        "BellIcon, MoonIcon, SunIcon",
        `export function A({ weight, rest }) {
          return <p><BellIcon weight={weight} /><MoonIcon {...rest} /><Glyph weight="light" /></p>;
        }`,
      ),
    );
    expect(found).toEqual({
      BellIcon: ["light", "regular"],
      MoonIcon: ["light", "regular"],
      SunIcon: ["regular"],
    });
  });
});
