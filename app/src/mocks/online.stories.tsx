import type { Meta, StoryObj } from "@storybook/react-vite";
import { ONLINE_SCENARIOS } from "./online-data.ts";
import { OnlineFlow } from "./online-flow.tsx";
import { SetupFrame } from "./setup-frame.tsx";

const meta = {
  title: "Mocks/Use it on your phone",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const O1 =
  "My pick. One question per page, like every other builder in the app. It shows only on the home server, after the first intake. Nothing is made in the Cloudflare account before the owner presses Put my brain online.";
const O2 =
  "All five steps on one page, and the current one is open. The owner sees the whole job at once, but the page is long and unlike the other builders.";

export const O1Wizard: Story = {
  name: "O1 (A) One step per page",
  parameters: { docs: { description: { story: O1 } } },
  render: () => (
    <SetupFrame title="O1 (A) One step per page" about={O1} scenarios={ONLINE_SCENARIOS} wide rail>
      {(scenario) => <OnlineFlow scenario={scenario} layout="wizard" />}
    </SetupFrame>
  ),
};

export const O1WizardSmall: Story = {
  name: "O1 (A) One step per page, small window",
  parameters: { docs: { description: { story: O1 } } },
  globals: { viewport: { value: "phone", isRotated: false } },
  render: () => (
    <SetupFrame
      title="O1 (A) One step per page, small window"
      about={O1}
      scenarios={ONLINE_SCENARIOS}
    >
      {(scenario) => <OnlineFlow scenario={scenario} layout="wizard" />}
    </SetupFrame>
  ),
};

export const O2Checklist: Story = {
  name: "O2 (B) All steps on one page",
  parameters: { docs: { description: { story: O2 } } },
  render: () => (
    <SetupFrame
      title="O2 (B) All steps on one page"
      about={O2}
      scenarios={ONLINE_SCENARIOS}
      wide
      rail
    >
      {(scenario) => <OnlineFlow scenario={scenario} layout="checklist" />}
    </SetupFrame>
  ),
};
