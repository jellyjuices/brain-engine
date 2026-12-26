import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { closedCurve, limbCurve, openCurve } from "@/components/illustration/curve.ts";
import { HomeScene, type HomeSceneProps } from "@/components/illustration/home-scene.tsx";

test("a curve bends through its points, and a corner mark keeps the point sharp", () => {
  expect(openCurve("0,0 30,30 60,0")).toBe(
    "M0.0 0.0C10.0 15.0 20.0 30.0 30.0 30.0C40.0 30.0 50.0 15.0 60.0 0.0",
  );
  expect(openCurve("0,0! 30,30! 60,0!")).toBe(
    "M0.0 0.0C0.0 0.0 30.0 30.0 30.0 30.0C30.0 30.0 60.0 0.0 60.0 0.0",
  );
  expect(closedCurve("0,0 30,0 30,30").endsWith("0.0 0.0Z")).toBe(true);
});

test("a limb leaves its root open, so it joins the body with no line, and closes for solid ink", () => {
  expect(limbCurve("0,0,5 0,40,5").endsWith("Z")).toBe(false);
  expect(limbCurve("0,0,5 0,40,5", true).endsWith("Z")).toBe(true);
});

test("the ready drawing shows only the parts that are set up", () => {
  function count(scene: HomeSceneProps): number {
    return render(<HomeScene {...scene} />).container.querySelectorAll("path").length;
  }
  const none = count({ moment: "ready" });
  expect(count({ moment: "ready", helper: "home" })).toBeGreaterThan(none);
  expect(count({ moment: "ready", answers: true })).toBeGreaterThan(none);
  expect(count({ moment: "ready", devices: true })).toBeGreaterThan(none);
});
