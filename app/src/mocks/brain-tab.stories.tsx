import type { Meta, StoryObj } from "@storybook/react-vite";
import { BRAIN_WORDS } from "./brain-tab-data.ts";
import { BrainTab } from "./brain-tab-page.tsx";
import { MockFrame } from "./settings-page-frame.tsx";

function helperIsOn() {
  const real = window.fetch;
  window.fetch = async (input, init) =>
    String(input).startsWith("/api/")
      ? new Response(JSON.stringify({ helper: "on" }), { status: 200 })
      : real(input, init);
  return () => {
    window.fetch = real;
  };
}

const meta = {
  title: "Mocks/Brain tab",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: helperIsOn,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const B1BrainTab: Story = {
  render: () => (
    <MockFrame title={BRAIN_WORDS.b1} views={BRAIN_WORDS.views}>
      {(view) => <BrainTab view={view} />}
    </MockFrame>
  ),
};
