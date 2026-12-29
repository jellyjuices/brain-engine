import type { ReactNode } from "react";
import { IntakeRoom } from "@/screens/intake/intake-room.tsx";
import styles from "./setup-room.module.css";

export interface SetupRoomProps {
  rail: ReactNode;
  phase?: string;
  light: number;
  turn: number;
  onDone?: () => void;
  children: ReactNode;
}

export function SetupRoom({ rail, phase, children, ...room }: SetupRoomProps) {
  return (
    <div className={styles.stage}>
      <div className={styles.room}>
        <IntakeRoom
          {...room}
          top={
            <div className={styles.top}>
              {rail}
              {phase && <p className={styles.phase}>{phase}</p>}
            </div>
          }
        >
          {children}
        </IntakeRoom>
      </div>
    </div>
  );
}
