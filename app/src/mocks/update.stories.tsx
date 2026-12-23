import type { Meta, StoryObj } from "@storybook/react-vite";
import { APP_STEP, RESTART_STEP } from "./update-data.ts";
import { UpdateMock } from "./update-mock.tsx";

const meta = {
  title: "Mocks/Update",
  component: UpdateMock,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta<typeof UpdateMock>;
export default meta;
type Story = StoryObj<typeof meta>;

export const UpToDate: Story = {
  name: "S1 Up to date",
  args: { start: { view: "current" } },
};

export const Ready: Story = {
  name: "S1 Update ready",
  args: { start: { view: "ready" } },
};

export const NotesOpen: Story = {
  name: "S1 Notes open",
  args: { start: { view: "ready", notesOpen: true } },
};

export const InProgress: Story = {
  name: "S1 Update in progress",
  args: { start: { view: "running", step: 1 } },
};

export const Restarting: Story = {
  name: "S1 Home server restarts",
  args: { start: { view: "running", step: RESTART_STEP } },
};

export const RestartSlow: Story = {
  name: "S1 Restart takes long",
  args: { start: { view: "running", step: RESTART_STEP, slow: true } },
};

export const AppStep: Story = {
  name: "S1 Last step, the app",
  args: { start: { view: "running", step: APP_STEP } },
};

export const Done: Story = {
  name: "S1 Done",
  args: { start: { view: "done" } },
};

export const Failed: Story = {
  name: "S1 Failed, old version back",
  args: { start: { view: "failed" } },
};

export const AppFailed: Story = {
  name: "S1 Failed, app only",
  args: { start: { view: "appFailed" } },
};

export const GitCheckout: Story = {
  name: "S1 Git checkout",
  args: { start: { view: "git" } },
};

export const NoInternet: Story = {
  name: "S1 No internet at the last check",
  args: { start: { view: "noInternet" } },
};

export const Checking: Story = {
  name: "S1 Check now in progress",
  args: { start: { view: "current", checking: true } },
};

export const DeviceOffline: Story = {
  name: "S1 This device is offline",
  args: { start: { view: "offline" } },
};

export const Loading: Story = {
  name: "S1 Loading",
  args: { start: { view: "loading" } },
};

export const LoadError: Story = {
  name: "S1 Could not load",
  args: { start: { view: "error" } },
};
