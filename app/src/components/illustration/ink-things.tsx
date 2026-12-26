import { Limb, Shape, Stroke } from "./ink.tsx";
import styles from "./ink.module.css";

const CLOUD =
  "M-62 30 C-84 30 -88 6 -68 2 C-70 -18 -44 -26 -34 -12 C-24 -34 14 -34 20 -12 C36 -24 62 -12 56 6 C80 6 80 32 58 30 C40 34 -40 33 -62 30 Z";

export function Cloud() {
  return <path className={styles.paper} d={CLOUD} />;
}

export function House() {
  return (
    <>
      <Shape points="33,-90! 32,-150! 50,-151! 51,-90!" />
      <Shape points="-64,0! -66,-50 -65,-92! 0,-148! 66,-93! 65,-40 66,0!" />
      <Limb fill="ink" points="-76,-84,2 -36,-120,2.4 0,-152,2" />
      <Limb fill="ink" points="77,-84,2 38,-120,2.4 0,-152,2" />
    </>
  );
}

export function Page({ tick }: { tick?: boolean }) {
  return (
    <>
      <Shape points="-19,-25! 0,-26 19,-24! 20,0 18,26! 0,25 -20,26! -19,0" />
      <Stroke points={tick ? "-9,-2! -3,6! 11,-12!" : "-10,-13 0,-14 10,-13|-10,-3 0,-4 8,-3"} />
      <Stroke points="-10,15 0,14 10,15" />
    </>
  );
}

export function NotesBox() {
  return (
    <>
      <Shape points="-20,-22! -26,-62! 2,-66! 6,-22!" />
      <Stroke points="-16,-52 -6,-54|-14,-42 -4,-44" />
      <Shape points="0,-22! 6,-56! 30,-52! 24,-20!" />
      <Stroke points="13,-45 22,-43" />
      <Shape points="-32,-34! 0,-32 33,-34! 30,0! 0,2 -29,0!" />
      <Stroke points="-10,-20 0,-19 10,-20" />
    </>
  );
}

export function Can() {
  return (
    <>
      <Shape points="-12,-10! 0,-8 12,-10! 11,10! 0,13 -11,10!" />
      <Shape points="-12,-10 0,-14 12,-10 0,-6" />
    </>
  );
}
