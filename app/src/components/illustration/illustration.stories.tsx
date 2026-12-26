import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { themed } from "../../../tokens/index.ts";
import { withLookColours } from "../../../tokens/look-guard.ts";
import { LOOKS, type Look } from "../../../tokens/look.ts";
import { hexOf, type Mode } from "../../../tokens/resolve.ts";
import { ErrorIllustration } from "./error-illustration.tsx";
import { HomeScene, type HomeSceneProps } from "./home-scene.tsx";
import { OfflineIllustration } from "./offline-illustration.tsx";
import { TimelineIllustration } from "./timeline-illustration.tsx";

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
  background: "var(--drawing-ground)",
};

function lookStyle(look: Look, mode: Mode): CSSProperties {
  const roles = Object.keys(themed).filter(
    (name) => name.startsWith("drawing-") || name === "background-primary",
  );
  const colours = withLookColours(look, () =>
    roles.map((name) => [`--${name}`, hexOf([name], mode)]),
  );
  return {
    ...Object.fromEntries(colours),
    padding: "var(--space-lg)",
    background: "var(--background-primary)",
  };
}

function LookRow({ look, mode }: { look: Look; mode: Mode }) {
  return (
    <figure style={{ margin: 0 }}>
      <figcaption>{`${look.name}, ${mode}`}</figcaption>
      <div style={{ ...gallery, ...lookStyle(look, mode) }}>
        <ErrorIllustration />
        <OfflineIllustration />
        <div style={ground}>
          <HomeScene moment="answersSaved" />
        </div>
        <div style={{ ...ground, background: "var(--drawing-ground-night)" }}>
          <HomeScene moment="interview" />
        </div>
      </div>
    </figure>
  );
}

export const DidNotLoad: Story = { render: () => <ErrorIllustration /> };
export const Offline: Story = { render: () => <OfflineIllustration /> };
export const NoAnswers: Story = { render: () => <TimelineIllustration /> };
export const Looks: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-xl)" }}>
      {LOOKS.flatMap((look) => [
        <LookRow key={`${look.id}-light`} look={look} mode="light" />,
        <LookRow key={`${look.id}-dark`} look={look} mode="dark" />,
      ])}
    </div>
  ),
};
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
