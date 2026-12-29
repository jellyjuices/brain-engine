import type { Meta, StoryObj } from "@storybook/react-vite";
import { spyOn } from "storybook/test";
import { setLinkStep, type LinkStep } from "@/lib/lock/link-state.ts";
import { LinkScreen } from "./link-screen.tsx";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)";

function at(step: LinkStep) {
  return () => {
    spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE);
    spyOn(window, "fetch").mockImplementation(async () => Response.json({ state: "waiting" }));
    setLinkStep(step);
    return () => setLinkStep(null);
  };
}

const meta = {
  title: "Screens/Link a device",
  component: LinkScreen,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta<typeof LinkScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WaitingForApproval: Story = {
  beforeEach: at({
    at: "waiting",
    id: "0b0f6a52-6d0e-4c0b-9a51-3f1d2f6a7c11",
    symbols: ["boat", "butterfly", "key", "mountains"],
    ends: Number.MAX_SAFE_INTEGER,
  }),
};

export const Refused: Story = { beforeEach: at({ at: "refused" }) };

export const TimedOut: Story = { beforeEach: at({ at: "timedOut" }) };
