import type { Meta, StoryObj } from "@storybook/react-vite";
import { ErrorIllustration } from "./error-illustration.tsx";
import { HomeScene, type HomeSceneProps } from "./home-scene.tsx";
import { OfflineIllustration } from "./offline-illustration.tsx";

const meta = { title: "Components/Illustration" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const ALL: HomeSceneProps = { moment: "ready", helper: "home", answers: true, devices: true };

const SCENES: Record<string, HomeSceneProps> = {
  "This is your home server": { moment: "movedIn" },
  "Link an agent": { moment: "meetHelper" },
  "Choose an agent": { moment: "chooseHelper" },
  "Set up a local model": { moment: "newHelper" },
  "The model did not answer": { moment: "asleepHelper" },
  "A local model is linked": { moment: "homeHelper" },
  "An AI app is linked": { moment: "farHelper" },
  "Your AI app links later": { moment: "waitingHelper" },
  "Do your first intake": { moment: "interview" },
  "Your first intake is done": { moment: "answersSaved" },
  "Link a device": { moment: "linkDevices" },
  "Finish linking your device": { moment: "plugIn" },
  "iPhone is linked": { moment: "deviceLinked" },
  "Your brain is online": { moment: "online" },
  "Ready, all steps done": ALL,
  "Ready, with an AI app": { ...ALL, helper: "away" },
  "Ready, all steps skipped": { moment: "ready" },
};

const gallery = {
  display: "grid",
  gap: "var(--space-xl)",
  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 20rem), 1fr))",
};

const ground = {
  padding: "var(--space-xl)",
  borderRadius: "var(--space-xl)",
  background: "color-mix(in oklch, var(--color-accent-400) 80%, var(--background-primary))",
};

export const Offline: Story = { render: () => <OfflineIllustration /> };
export const DidNotLoad: Story = { render: () => <ErrorIllustration /> };
export const Home: Story = {
  render: () => (
    <div style={gallery}>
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
