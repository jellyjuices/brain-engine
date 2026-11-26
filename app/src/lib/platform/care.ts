import { go, routeSnapshot } from "./router.ts";

export const CARE_CALL = "tel:988";
export const CARE_TEXT = "sms:988";

export function showCare() {
  if (routeSnapshot().name !== "care") go("/care");
}

export function showCareFrom(data: unknown) {
  if (data && typeof data === "object" && (data as { care?: unknown }).care === true) showCare();
}
