import type { Meta, StoryObj } from "@storybook/react-vite";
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

const meta = {
  title: "Approved/Layout choices",
  parameters: { layout: "fullscreen" },
  beforeEach: blockServer,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const M1ToastAboveSkip: Story = {
  globals: { viewport: { value: "phone", isRotated: false } },
  render: () => <LayoutToast />,
};
