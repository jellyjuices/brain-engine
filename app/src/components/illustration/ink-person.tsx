import { Eye } from "./ink-eye.tsx";
import { Place, Shape, Stroke } from "./ink.tsx";

export function Head({ talks }: { talks?: boolean }) {
  return (
    <>
      <Shape points="-13,-13 0,-19 12,-15 15,-5 21,2 20,6 15,7 15,13 8,19 -6,17 -15,6" />
      <Eye x={8} y={-3} />
      <Place line={2.8}>
        {talks ? (
          <Shape fill="accent" points="3,6! 15,6! 13,13 8,15 4,12" />
        ) : (
          <Stroke points="3,8 5,12 10,12" />
        )}
      </Place>
      <Shape
        fill="ink"
        points="-7,17 -17,15 -21,2 -20,-14 -9,-25 7,-26 17,-17 15,-10 6,-15 -2,-9 -4,0 -7,5"
      />
      <Shape fill="ink" points="-17,-19 -28,-19 -31,-29 -23,-37 -12,-34 -9,-25" />
      <Shape points="-5,-1 -10,1 -8,8 -3,7" />
    </>
  );
}

export function OpenHand() {
  return (
    <Shape points="-5,1 -7,-6 -14,-11 -11,-15 -5,-12 -7,-21 -3,-23 0,-15 1,-25 5,-25 5,-15 10,-22 13,-19 9,-9 5,1" />
  );
}

export function GripHand() {
  return (
    <>
      <Shape points="-6,2 -9,-6 -4,-13 6,-12 9,-4 5,3" />
      <Place line={2.8}>
        <Stroke points="1,-8 6,-7|1,-3 7,-2" />
      </Place>
    </>
  );
}

export function Shoe() {
  return (
    <>
      <Shape points="-9,-9 1,-9 6,-2 18,1 23,7 21,11! -10,11! -12,2" />
      <Stroke points="-10,6 5,7 21,7" />
    </>
  );
}
