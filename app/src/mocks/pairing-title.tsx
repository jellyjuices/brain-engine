import { useEffect, useRef } from "react";
import clsx from "clsx";
import styles from "./pairing-page.module.css";

export interface PairingTitleProps {
  children: string;
  brand?: boolean;
  focus?: boolean;
}

export function PairingTitle({ children, brand, focus = true }: PairingTitleProps) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) title.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <h1 ref={title} tabIndex={-1} className={clsx(styles.title, brand && styles.brand)}>
      {children}
    </h1>
  );
}
