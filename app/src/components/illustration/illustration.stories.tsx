import type { Meta, StoryObj } from "@storybook/react-vite";
import { ErrorIllustration } from "./error-illustration.tsx";
import { OfflineIllustration } from "./offline-illustration.tsx";

const meta = { title: "Components/Illustration" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Offline: Story = { render: () => <OfflineIllustration /> };
export const DidNotLoad: Story = { render: () => <ErrorIllustration /> };
