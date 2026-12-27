import type { Meta, StoryObj } from "@storybook/react-vite";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { pagePath, type PageId } from "./page-ids.ts";
import { SettingsScreen } from "./settings.tsx";
import { ON_NEW, READY, serveStory, updateRun, type StoryStart } from "./update-story-server.ts";

function openAt(path: string, start?: StoryStart) {
  return () => {
    const first = location.pathname + location.search;
    const stopServer = serveStory(start)();
    history.replaceState({ depth: 0 }, "", path);
    startRouter();
    return () => {
      stopRouter();
      stopServer();
      history.replaceState(null, "", first);
    };
  };
}

function onPage(page: PageId, start?: StoryStart) {
  return openAt(pagePath(page), start);
}

const meta = {
  title: "Screens/Settings",
  component: SettingsScreen,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  decorators: [
    (Story) => (
      <main style={{ padding: "var(--space-xl) var(--layout-gutter)", minHeight: "100dvh" }}>
        <Story />
      </main>
    ),
  ],
} satisfies Meta<typeof SettingsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Groups: Story = { beforeEach: openAt("/settings") };

export const GroupsUpdateReady: Story = { beforeEach: openAt("/settings", { status: READY }) };

export const GroupsAway: Story = { beforeEach: openAt("/settings", { answer: "offline" }) };

export const Storage: Story = { beforeEach: onPage("server/storage") };

export const AppSettings: Story = { beforeEach: onPage("app") };

export const Lock: Story = { beforeEach: onPage("app/lock") };

export const NothingToSync: Story = { beforeEach: onPage("app/unsent") };

export const UpdateReady: Story = { beforeEach: onPage("server", { status: READY }) };

export const UpToDate: Story = { beforeEach: onPage("server") };

export const NotCheckedYet: Story = {
  beforeEach: onPage("server", { status: { latest: undefined, checked: undefined } }),
};

export const InProgress: Story = {
  beforeEach: onPage("server", { status: { ...READY, run: updateRun({ step: "install" }) } }),
};

export const HomeServerRestarts: Story = {
  beforeEach: onPage("server", { status: { ...READY, run: updateRun({ step: "restart" }) } }),
};

export const Done: Story = {
  beforeEach: onPage("server", {
    status: {
      ...ON_NEW,
      run: updateRun({ step: "app", state: "done", finished: new Date().toISOString() }),
    },
  }),
};

export const FailedOldVersionBack: Story = {
  beforeEach: onPage("server", {
    status: {
      ...READY,
      run: updateRun({ step: "check", state: "failed", reason: "The new version did not start." }),
    },
  }),
};

export const FailedAppOnly: Story = {
  beforeEach: onPage("server", {
    status: { ...ON_NEW, run: updateRun({ step: "app", state: "appFailed" }) },
  }),
};

export const GitCheckout: Story = {
  beforeEach: onPage("server", { status: { source: "git" }, check: "noAddress" }),
};

export const NoInternetAtLastCheck: Story = {
  beforeEach: onPage("server", { status: { checkFailed: true } }),
};

export const CheckFails: Story = { beforeEach: onPage("server", { check: "fails" }) };

export const DeviceOffline: Story = { beforeEach: onPage("server", { answer: "offline" }) };

export const Loading: Story = { beforeEach: onPage("server", { answer: "never" }) };

export const CouldNotLoad: Story = { beforeEach: onPage("server", { answer: "error" }) };
