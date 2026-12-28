import type { ComponentType } from "react";
import { copy } from "@/content/index.ts";
import { AgentPage } from "./agent-page.tsx";
import { AgentTokenPage } from "./agent-token-page.tsx";
import { AppPage } from "./app-page.tsx";
import { LockPage } from "./lock-page.tsx";
import type { PageId } from "./page-ids.ts";
import { ServerPage } from "./server-page.tsx";
import { StoragePage } from "./storage-page.tsx";
import { UnsentPage } from "./unsent-page.tsx";
import type { SettingsState } from "./use-settings.ts";

export interface SettingsPage {
  title: string;
  sub: string;
  awaySub?: string;
  Body: ComponentType<{ settings: SettingsState }>;
}

export const SETTINGS_PAGES: Record<PageId, SettingsPage> = {
  server: { title: copy.settings.homeServer, sub: copy.settings.serverHint, Body: ServerPage },
  "server/agent": { title: copy.setup.agent.title, sub: copy.setup.agent.hint, Body: AgentPage },
  "server/agent/token": {
    title: copy.setup.agent.details,
    sub: copy.setup.agent.detailsHint,
    Body: AgentTokenPage,
  },
  "server/storage": {
    title: copy.settings.storage,
    sub: copy.settings.storageHint,
    Body: StoragePage,
  },
  app: { title: copy.settings.appSettings, sub: copy.settings.appSettingsHint, Body: AppPage },
  "app/lock": { title: copy.settings.lock, sub: copy.settings.lockHint, Body: LockPage },
  "app/unsent": {
    title: copy.common.syncing,
    sub: copy.settings.unsentHint,
    awaySub: copy.settings.unsentAwayHint,
    Body: UnsentPage,
  },
};
