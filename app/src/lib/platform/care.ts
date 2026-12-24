import { LOCAL } from "@/lib/storage/keys.ts";
import { go, routeSnapshot } from "./router.ts";

export const CARE_CALL = "tel:988";
export const CARE_TEXT = "sms:988";

export function careOn() {
  return localStorage.getItem(LOCAL.careOff) === null;
}

export function setCareOn(on: boolean) {
  if (on) localStorage.removeItem(LOCAL.careOff);
  else localStorage.setItem(LOCAL.careOff, "1");
}

export function showCare(replace = false) {
  if (careOn() && routeSnapshot().name !== "care") go("/care", replace);
}

export function showCareFrom(data: unknown) {
  if (data && typeof data === "object" && (data as { care?: unknown }).care === true) showCare();
}
