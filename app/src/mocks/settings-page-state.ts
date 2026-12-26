import { useLayoutEffect, useState } from "react";
import { useUpdate } from "@/screens/settings/use-update.ts";
import { lookVars } from "../../tokens/look.ts";
import { BRAIN, workersHost } from "./pairing-data.ts";
import {
  LOCAL_AGENTS,
  WAITING_LINES,
  type Agent,
  type SettingsView,
} from "./settings-page-data.ts";
import { FIRST_LOOK, lookOf } from "./settings-page-look-data.ts";
import type { LookChoices } from "./settings-page-look-dials.ts";
import { usePrivacySample } from "./settings-page-privacy-state.ts";

function useLiveLook(choices: LookChoices) {
  useLayoutEffect(() => {
    const vars = Object.entries(lookVars(lookOf(choices)));
    const { style } = document.documentElement;
    vars.forEach(([name, value]) => style.setProperty(name, value));
    return () => vars.forEach(([name]) => style.removeProperty(name));
  }, [choices]);
}

export function useSettingsSample(view: SettingsView) {
  const away = view === "away";
  const fresh = view === "fresh";
  const update = useUpdate();
  const [lines, setLines] = useState(view === "waiting" || away ? WAITING_LINES : []);
  const [agent, setAgent] = useState<Agent | null>(fresh ? null : LOCAL_AGENTS[0]!);
  const [host, setHost] = useState(fresh ? null : workersHost(BRAIN.account));
  const [finger, setFinger] = useState(true);
  const [name, setName] = useState(BRAIN.name);
  const [look, setLook] = useState(FIRST_LOOK);
  const privacy = usePrivacySample(fresh);
  useLiveLook(look);
  return {
    view,
    away,
    fresh,
    update,
    lines,
    sync: () => setLines([]),
    agent,
    setAgent,
    host,
    setHost,
    finger,
    setFinger,
    name,
    setName,
    look,
    setLook,
    privacy,
  };
}

export type SettingsSample = ReturnType<typeof useSettingsSample>;
