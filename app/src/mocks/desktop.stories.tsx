import type { Meta, StoryObj } from "@storybook/react-vite";
import { DesktopApp } from "./desktop-app.tsx";
import { openDesktopStory } from "./desktop-store.ts";

const meta = {
  title: "Approved/Wide screen",
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        laptop: {
          name: "Laptop (1280)",
          styles: { width: "1280px", height: "800px" },
          type: "desktop",
        },
        veryWide: {
          name: "Very wide (1920)",
          styles: { width: "1920px", height: "1080px" },
          type: "desktop",
        },
      },
    },
  },
  globals: { viewport: { value: "desktop", isRotated: false } },
  beforeEach: openDesktopStory,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const T1WideScreen: Story = {
  render: () => <DesktopApp />,
};
