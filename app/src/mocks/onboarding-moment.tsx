import { useEffect, useRef } from "react";
import { SetupMoment, type SetupMomentProps } from "@/screens/setup/setup-moment.tsx";
import styles from "./onboarding-moment.module.css";

export function OnboardingMoment(props: SetupMomentProps) {
  const { title } = props;
  const moment = useRef<HTMLDivElement>(null);

  useEffect(() => moment.current?.querySelector("h1")?.focus({ preventScroll: true }), [title]);

  return (
    <div ref={moment} className={styles.moment}>
      <SetupMoment key={title} {...props} />
    </div>
  );
}
