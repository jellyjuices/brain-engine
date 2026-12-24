import type { Meta, StoryObj } from "@storybook/react-vite";
import { serveGoalsStory } from "@/screens/goals/goals-story-server.ts";
import { LayoutBuilder } from "./layout-builder.tsx";
import { LayoutAdd, LayoutJournal, LayoutWidth } from "./layout-pages.tsx";
import { LayoutScenario } from "./layout-scenario.tsx";
import { LayoutToast } from "./layout-toast.tsx";

function blockServer() {
  const real = window.fetch;
  window.fetch = (input, init) =>
    String(input).startsWith("/api/")
      ? Promise.reject(new TypeError("offline"))
      : real(input, init);
  return () => {
    window.fetch = real;
  };
}

const small = { viewport: { value: "phone", isRotated: false } };
const wide = { viewport: { value: "desktop", isRotated: false } };

const meta = {
  title: "Mocks/Layout choices",
  parameters: { layout: "fullscreen" },
  beforeEach: blockServer,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const M1ToastAboveSkip: Story = {
  globals: small,
  render: () => <LayoutToast />,
};

export const N1SaveComesToTheBox: Story = {
  globals: wide,
  beforeEach: serveGoalsStory(),
  render: () => <LayoutAdd option="n1" />,
};

export const N2BoxOpensBesideSave: Story = {
  globals: wide,
  beforeEach: serveGoalsStory(),
  render: () => <LayoutAdd option="n2" />,
};

export const P1GlowToTheCorner: Story = {
  globals: wide,
  render: () => (
    <LayoutScenario option="p1">
      <LayoutBuilder />
    </LayoutScenario>
  ),
};

export const Q1GoalsFullWidth: Story = {
  globals: wide,
  beforeEach: serveGoalsStory(),
  render: () => <LayoutWidth option="q1" />,
};

export const Q2OneColumnForAll: Story = {
  globals: wide,
  beforeEach: serveGoalsStory(),
  render: () => <LayoutWidth option="q2" />,
};

export const R1SpaceAboveAdd: Story = {
  globals: small,
  render: () => <LayoutJournal />,
};
