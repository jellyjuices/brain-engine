import { screen } from "@testing-library/react";
import { copy } from "@/content/index.ts";

export async function comeBackAfterApproval() {
  await screen.findByText(copy.pairing.waiting.title);
  document.dispatchEvent(new Event("visibilitychange"));
}
