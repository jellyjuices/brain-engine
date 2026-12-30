import { createElement, forwardRef, type ReactElement } from "react";
import type { Icon, IconProps, IconWeight } from "@phosphor-icons/react";
import IconBase from "@phosphor-icons/react/dist/lib/IconBase";

const DEFAULT_WEIGHT: IconWeight = "regular";

export function makeIcon(name: string, drawn: [IconWeight, ReactElement][]): Icon {
  const weights = new Map(drawn);
  function keptWeight(asked: IconWeight): IconWeight | undefined {
    if (weights.has(asked)) return asked;
    if (import.meta.env.DEV) {
      throw new Error(`${name} has no ${asked} weight in this build. Run: npm run icons`);
    }
    return drawn[0]?.[0];
  }
  const Glyph = forwardRef<SVGSVGElement, IconProps>(function Glyph(props, ref) {
    const weight = keptWeight(props.weight ?? DEFAULT_WEIGHT);
    return createElement(IconBase, { ...props, ref, weight, weights });
  });
  Glyph.displayName = name;
  return Glyph;
}
