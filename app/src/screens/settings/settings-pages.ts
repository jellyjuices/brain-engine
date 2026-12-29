import type { ComponentType } from "react";
import { copy } from "@/content/index.ts";
import { AgentPage } from "./agent-page.tsx";
import { AgentTokenPage } from "./agent-token-page.tsx";
import { AppPage } from "./app-page.tsx";
import { AddDevicePage } from "./devices/add-device-page.tsx";
import { DevicePage } from "./devices/device-page.tsx";
import { DevicesPage } from "./devices/devices-page.tsx";
import { IntakePrivacyPage } from "./intake-privacy-page.tsx";
import { LockPage } from "./lock-page.tsx";
import type { PageId } from "./page-ids.ts";
import { PluginPage } from "./plugins/plugin-page.tsx";
import { PluginSetupPage } from "./plugins/plugin-setup-page.tsx";
import { PluginsPage } from "./plugins/plugins-page.tsx";
import { PrivacyPage } from "./privacy-page.tsx";
import { ServerPage } from "./server-page.tsx";
import { StoragePage } from "./storage-page.tsx";
import { UnsentPage } from "./unsent-page.tsx";
import type { SettingsState } from "./use-settings.ts";

export interface SettingsPage {
  title: string;
  sub?: string;
  awaySub?: string;
  ownHeader?: boolean;
  offlineSign?: (settings: SettingsState) => boolean;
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
  privacy: { title: copy.privacy.title, sub: copy.privacy.hint, Body: PrivacyPage },
  "privacy/intake": {
    title: copy.privacy.intake.title,
    sub: copy.privacy.intake.hint,
    Body: IntakePrivacyPage,
  },
  devices: {
    title: copy.devices.title,
    sub: copy.devices.hint,
    offlineSign: ({ devices }) => devices.kind === "offline",
    Body: DevicesPage,
  },
  "devices/add": { title: copy.devices.add, Body: AddDevicePage },
  "devices/device": { title: copy.devices.title, ownHeader: true, Body: DevicePage },
  plugins: { title: copy.plugins.title, sub: copy.plugins.hint, Body: PluginsPage },
  "plugins/plugin": { title: copy.plugins.title, ownHeader: true, Body: PluginPage },
  "plugins/plugin/setup": { title: copy.plugins.title, ownHeader: true, Body: PluginSetupPage },
  app: { title: copy.settings.appSettings, sub: copy.settings.appSettingsHint, Body: AppPage },
  "app/lock": { title: copy.settings.lock, sub: copy.settings.lockHint, Body: LockPage },
  "app/unsent": {
    title: copy.common.syncing,
    sub: copy.settings.unsentHint,
    awaySub: copy.settings.unsentAwayHint,
    Body: UnsentPage,
  },
};
