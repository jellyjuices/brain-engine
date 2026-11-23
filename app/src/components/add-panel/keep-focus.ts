import type { SyntheticEvent } from "react";

export function keepFocus(e: SyntheticEvent) {
  e.preventDefault();
}
