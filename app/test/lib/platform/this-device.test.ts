import { expect, it } from "vitest";
import { thisDevice } from "@/lib/platform/this-device.ts";

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/19.0 Safari/605.1.15";

it.each([
  ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Mobile/15E148", 5, "phone"],
  ["iPad", MAC, 5, "tablet"],
  ["Laptop", MAC, 0, "laptop"],
  ["Phone", "Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/140 Mobile Safari/537.36", 5, "phone"],
  ["Tablet", "Mozilla/5.0 (Linux; Android 16; SM-X710) Chrome/140 Safari/537.36", 5, "tablet"],
])("suggests %s for its browser", (name, userAgent, maxTouchPoints, type) => {
  expect(thisDevice({ userAgent, maxTouchPoints } as Navigator)).toEqual({ type, name });
});
