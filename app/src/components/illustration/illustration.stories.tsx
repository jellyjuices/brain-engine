import type { Meta, StoryObj } from "@storybook/react-vite";
import { ErrorIllustration } from "./error-illustration.tsx";
import { HomeScene, type HomeSceneProps } from "./home-scene.tsx";
import { OfflineIllustration } from "./offline-illustration.tsx";

const meta = { title: "Components/Illustration" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const SCENES: Record<string, HomeSceneProps> = {
  "Moved in": { mood: "happy", box: true },
  "An agent on this computer": { lamp: { state: "on", place: "inside" } },
  "The agent does not answer": { mood: "sad", lamp: { state: "asleep", place: "inside" } },
  "An agent online": { mood: "happy", lamp: { state: "on", place: "outside" } },
  "First intake": { visitor: true, night: true },
  "Linked devices": { mood: "happy", devices: true, lamp: { state: "on", place: "inside" } },
  "All set": {
    mood: "happy",
    visitor: true,
    devices: true,
    lamp: { state: "on", place: "inside" },
  },
};

const ground = {
  padding: "var(--space-3xl) var(--space-lg)",
  background: "var(--color-accent-700)",
};

export const Offline: Story = { render: () => <OfflineIllustration /> };
export const DidNotLoad: Story = { render: () => <ErrorIllustration /> };
export const Home: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-2xl)", maxWidth: "27rem" }}>
      {Object.entries(SCENES).map(([name, scene]) => (
        <figure key={name} style={{ margin: 0 }}>
          <div style={ground}>
            <HomeScene {...scene} />
          </div>
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  ),
};
