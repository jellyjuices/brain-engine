import { KindIcon, type KindIconState } from "@/components/kind-icon/kind-icon.tsx";
import { deviceLook, type DeviceType } from "@/lib/notes/kinds.ts";
import styles from "./devices-mock.module.css";

export interface DeviceHeroProps {
  type: DeviceType;
  title: string;
  line?: string | false;
  state?: KindIconState;
  linked?: boolean;
  as?: "h1" | "h2";
}

export function DeviceHero({
  type,
  title,
  line,
  state,
  linked,
  as: Heading = "h2",
}: DeviceHeroProps) {
  const { shape, icon } = deviceLook(type);
  return (
    <div className={styles.hero}>
      <KindIcon
        name={shape}
        icon={icon}
        size="xl"
        state={state}
        variant={linked ? "primary" : "default"}
      />
      <Heading className={styles.name}>{title}</Heading>
      {line && <p className={styles.line}>{line}</p>}
    </div>
  );
}
