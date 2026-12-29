import { useState, useSyncExternalStore } from "react";
import { startIntakeTrack } from "@/lib/flows/intake/intake-flow.ts";
import {
  changeSetupIntake,
  openSetupIntake,
  setupIntakeSnapshot,
  subscribeSetupIntake,
  type SetupIntake,
} from "@/lib/flows/setup/setup-intake-flow.ts";
import type { IntakeTrack } from "@/lib/sync/intake.ts";

function begin(track: IntakeTrack) {
  changeSetupIntake({ track });
  void startIntakeTrack(track);
}

export function useSetupIntake(kept: SetupIntake) {
  useState(() => openSetupIntake(kept));
  const now = useSyncExternalStore(subscribeSetupIntake, setupIntakeSnapshot);
  return {
    ...now,
    begin,
    goOn: () => changeSetupIntake({ goesOn: true }),
    end: () => changeSetupIntake({ track: undefined, goesOn: undefined }),
  };
}

export type SetupIntakeState = ReturnType<typeof useSetupIntake>;
