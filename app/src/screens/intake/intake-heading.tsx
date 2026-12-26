import clsx from "clsx";
import { useEffect, useRef } from "react";
import styles from "./intake.module.css";

const LONG_QUESTION = 110;

export function IntakeHeading({ text }: { text: string }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <h1
      ref={heading}
      tabIndex={-1}
      className={clsx(styles.question, text.length > LONG_QUESTION && styles.isLong)}
    >
      {text}
    </h1>
  );
}
