import type { Meta, StoryObj } from "@storybook/react-vite";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import type { DeviceClaim } from "@/lib/sync/claims-api.ts";
import { ClaimApproval } from "./claim-approval.tsx";
import { NewDevice } from "./new-device.tsx";

const CLAIM: DeviceClaim = {
  id: "0b0f6a52-6d0e-4c0b-9a51-3f1d2f6a7c11",
  name: "iPhone",
  type: "phone",
  symbols: ["boat", "butterfly", "key", "mountains"],
};

function stay() {}

const meta = {
  title: "Screens/Settings/Add a device",
  component: NewDevice,
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
  args: { onDone: stay, onAnother: stay, children: null },
  decorators: [
    (Story) => (
      <main style={{ padding: "0 var(--layout-gutter)", minHeight: "100dvh" }}>
        <PageHeader title={copy.devices.add} onBack={stay} />
        <Story />
      </main>
    ),
  ],
} satisfies Meta<typeof NewDevice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ClaimToApprove: Story = {
  args: { children: <ClaimApproval claim={CLAIM} onAnswer={stay} /> },
};

export const Approved: Story = { args: { device: CLAIM } };
