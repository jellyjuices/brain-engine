import type { Meta, StoryObj } from "@storybook/react-vite";
import { SettingsScreen } from "./settings.tsx";
import { ON_NEW, READY, serveStory, updateRun } from "./update-story-server.ts";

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

export const UpdateReady: Story = {
  beforeEach: serveStory({ status: READY }),
};

export const UpToDate: Story = { beforeEach: serveStory() };

export const NotCheckedYet: Story = {
  beforeEach: serveStory({ status: { latest: undefined, checked: undefined } }),
};

export const InProgress: Story = {
  beforeEach: serveStory({ status: { ...READY, run: updateRun({ step: "install" }) } }),
};

export const HomeServerRestarts: Story = {
  beforeEach: serveStory({ status: { ...READY, run: updateRun({ step: "restart" }) } }),
};

export const Done: Story = {
  beforeEach: serveStory({
    status: {
      ...ON_NEW,
      run: updateRun({ step: "app", state: "done", finished: new Date().toISOString() }),
    },
  }),
};

export const FailedOldVersionBack: Story = {
  beforeEach: serveStory({
    status: {
      ...READY,
      run: updateRun({ step: "check", state: "failed", reason: "The new version did not start." }),
    },
  }),
};

export const FailedAppOnly: Story = {
  beforeEach: serveStory({
    status: { ...ON_NEW, run: updateRun({ step: "app", state: "appFailed" }) },
  }),
};

export const GitCheckout: Story = {
  beforeEach: serveStory({ status: { source: "git" }, check: "noAddress" }),
};

export const NoInternetAtLastCheck: Story = {
  beforeEach: serveStory({ status: { checkFailed: true } }),
};

export const CheckFails: Story = { beforeEach: serveStory({ check: "fails" }) };

export const DeviceOffline: Story = { beforeEach: serveStory({ answer: "offline" }) };

export const Loading: Story = { beforeEach: serveStory({ answer: "never" }) };

export const CouldNotLoad: Story = { beforeEach: serveStory({ answer: "error" }) };
