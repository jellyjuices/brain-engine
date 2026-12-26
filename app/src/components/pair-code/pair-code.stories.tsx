import type { Meta, StoryObj } from "@storybook/react-vite";
import { spyOn } from "storybook/test";
import { PairCode } from "./pair-code.tsx";

function answer(status: number, body: object) {
  spyOn(window, "fetch").mockImplementation(async () => Response.json(body, { status }));
}

const meta = {
  title: "Components/Pair code",
  component: PairCode,
  beforeEach: () => answer(200, { code: "7KQM4TXB", expires_in: 600 }),
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "var(--layout-max-width)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PairCode>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Code: Story = {};
export const LastMinute: Story = {
  beforeEach: () => answer(200, { code: "R2HW9CNE", expires_in: 45 }),
};
export const NoCode: Story = { beforeEach: () => answer(500, {}) };
export const Offline: Story = {
  beforeEach: () => {
    spyOn(navigator, "onLine", "get").mockReturnValue(false);
  },
};
