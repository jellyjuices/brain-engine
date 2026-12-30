import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CalendarDotsIcon,
  FigmaLogoIcon,
  MicrophoneIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import { fn } from "storybook/test";
import { List } from "@/components/list/list.tsx";
import { SkeletonCards } from "@/components/skeleton-list/skeleton-cards.tsx";
import { PluginCard } from "./plugin-card.tsx";
import type { PluginState } from "./plugin-icon.tsx";

const CARDS: { title: string; does: string; state: PluginState; icon?: PhosphorIcon }[] = [
  {
    title: "Calendar feed",
    does: "Shows your dated to-dos in your calendar app.",
    state: "connected",
    icon: CalendarDotsIcon,
  },
  {
    title: "Hex voice input",
    does: "Adds what you say to your journal.",
    state: "broken",
    icon: MicrophoneIcon,
  },
  {
    title: "Saved articles",
    does: "Adds each article you save as a resource.",
    state: "available",
  },
  {
    title: "Figma",
    does: "Reads the Figma pages that you link.",
    state: "planned",
    icon: FigmaLogoIcon,
  },
];

const meta = {
  title: "Components/Plugin card",
  component: PluginCard,
  args: { ...CARDS[0]!, onClick: fn() },
  argTypes: {
    state: {
      control: "inline-radio",
      options: ["available", "connected", "broken", "planned"],
    },
    icon: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "var(--layout-max-width)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PluginCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <List variant="gallery">
      <PluginCard {...args} />
    </List>
  ),
};

export const AllStates: Story = {
  render: () => (
    <List variant="gallery">
      {CARDS.map((card) => (
        <PluginCard key={card.title} {...card} onClick={fn()} />
      ))}
    </List>
  ),
};

export const Loading: Story = {
  render: () => <SkeletonCards count={4} label="Loading your plugins" />,
};
