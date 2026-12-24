import { useState, type ReactNode } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { PAIR_WORDS } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export interface PairingFrameProps<Scene extends string> {
  label: string;
  note?: string;
  scenes: { value: Scene; label: string }[];
  start: Scene;
  children: (scene: Scene) => ReactNode;
}

export function PairingFrame<Scene extends string>({
  label,
  note,
  scenes,
  start,
  children,
}: PairingFrameProps<Scene>) {
  const [scene, setScene] = useState(start);
  return (
    <div className={styles.frame}>
      <p className={styles.label}>{label}</p>
      <ViewTabs
        views={scenes}
        value={scene}
        onValueChange={(next) => setScene(next as Scene)}
        label={PAIR_WORDS.scenario}
      />
      {note && <p className={styles.note}>{note}</p>}
      <div key={scene} className={styles.stage}>
        {children(scene)}
      </div>
      <Toasts />
    </div>
  );
}
