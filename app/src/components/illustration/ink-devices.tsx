import type { ReactNode } from "react";
import { Limb, Shape, Stroke } from "./ink.tsx";

export function HomeComputer({ children }: { children?: ReactNode }) {
  return (
    <>
      <Shape points="50,-60! 50,-116! 68,-117! 69,-60!" />
      <Shape points="-102,-62! 0,-125! 103,-62!" />
      <Limb fill="ink" points="-112,-60,2 -56,-94,2.8 0,-127,2" />
      <Limb fill="ink" points="113,-60,2 57,-94,2.8 0,-127,2" />
      <Computer>{children}</Computer>
    </>
  );
}

export function Computer({ children }: { children?: ReactNode }) {
  return (
    <>
      <Shape points="-22,66! -26,98! 28,98! 22,65!" />
      <Shape points="-46,104! -40,96 0,94 42,96 48,104!" fill="ink" />
      <Shape points="-94,-62 -90,-70 0,-72 90,-71 95,-64 97,0 95,64 90,72 0,74 -90,72 -95,65 -96,0" />
      <Shape
        fill="ink"
        points="-82,-54 -78,-58 0,-59 78,-58 83,-53 84,0 82,46 78,50 0,51 -78,50 -83,45 -84,0"
      />
      {children}
      <Shape points="-91,50! 0,51 92,50! 93,64 90,71 0,74 -90,72 -93,65" />
    </>
  );
}

export function Phone({ on }: { on?: boolean }) {
  return (
    <>
      <Shape points="-34,-76 -26,-84 0,-85 27,-84 35,-75 37,0 35,76 27,84 0,85 -27,84 -35,76 -37,0" />
      <Shape
        fill={on ? "paper" : "ink"}
        points="-26,-66 -22,-71 0,-72 22,-71 27,-66 28,0 26,58 22,62 0,63 -22,62 -27,58 -28,0"
      />
      <Stroke points="-6,74 7,74" />
      {on && <Stroke points="-13,-12! -3,0! 14,-26!|-12,26 0,25 12,26" />}
    </>
  );
}

export function Laptop() {
  return (
    <>
      <Shape points="-46,-62 -41,-67 0,-68 42,-67 47,-62 48,-6! -47,-6!" />
      <Shape points="-38,-55 -35,-59 0,-60 35,-59 39,-55 39,-12! -38,-12!" />
      <Stroke points="-24,-37! -16,-28! -3,-47!|10,-42 26,-42|10,-29 22,-29" />
      <Shape points="-58,-7! 0,-6 59,-7! 55,0 49,2 0,3 -49,2 -55,0" />
    </>
  );
}
