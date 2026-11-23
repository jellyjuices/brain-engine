import type { IconWeight, Icon as PhosphorIcon } from "@phosphor-icons/react";

export function Icon({ icon: Glyph, weight }: { icon: PhosphorIcon; weight?: IconWeight }) {
  return <Glyph aria-hidden="true" focusable="false" weight={weight} />;
}
