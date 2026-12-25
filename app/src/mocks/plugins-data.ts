import {
  CalendarDotsIcon,
  FigmaLogoIcon,
  GoogleLogoIcon,
  MicrophoneIcon,
  SlackLogoIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";

export interface PluginField {
  key: string;
  label: string;
  kind: "text" | "secret" | "copy";
  help: string;
  to?: string;
  caution?: string;
  value?: string;
}

export interface MockPlugin {
  name: string;
  title: string;
  icon?: PhosphorIcon;
  does: string;
  reads: string;
  changes: string;
  needs: string;
  now: string;
  stops: string;
  safe?: string;
  setup: PluginField[];
  on: boolean;
  staleCopy?: boolean;
  signIn?: string;
}

const CALENDAR: MockPlugin = {
  name: "calendar",
  title: "Calendar feed",
  icon: CalendarDotsIcon,
  does: "Shows your dated to-dos and events in your calendar app.",
  reads: "The words and dates of your open to-dos and events",
  changes: "Nothing. A change in your calendar app does not reach your brain.",
  needs: "A linked device, and a calendar app that adds a calendar from a link",
  now: "Your calendar app shows your dated to-dos and events after it reads the link. This can take a few hours.",
  stops:
    "The feed link stops, so your calendar app gets no new dates. Your to-dos and events stay in your brain. The link is the same if you connect again.",
  on: false,
  setup: [
    {
      key: "feed_url",
      label: "Feed link",
      kind: "copy",
      to: "your calendar app",
      caution: "Anyone with this link can read your to-dos and their dates.",
      help: "In your calendar app, add a calendar from a link. In Google Calendar, open Other calendars, then From URL.",
      value: "https://brain.example.com/cal/made-up-link.ics",
    },
  ],
};

const HEX: MockPlugin = {
  name: "hex",
  title: "Hex voice input",
  icon: MicrophoneIcon,
  does: 'Adds what you say after the word "brain" to your journal.',
  reads: 'Only what you say after the word "brain"',
  changes: 'Adds a journal entry each time you start with "brain"',
  needs: "The Hex app on your home server",
  now: 'Start with the word "brain" when you speak in Hex. What you say after it goes to your journal.',
  stops:
    "Hex stops adding to your journal. Each entry it added stays in your brain. Your home server keeps the address for the next time.",
  safe: "What you said waits on the computer with Hex. It goes to your journal after the fix.",
  on: false,
  setup: [
    {
      key: "brain_url",
      label: "Home server address",
      kind: "text",
      help: "This address is correct when Hex runs on your home server.",
      value: "http://127.0.0.1:8787",
    },
    {
      key: "script_line",
      label: "Line for Hex",
      kind: "copy",
      to: "Hex",
      help: "In Hex, paste the line in the command that runs after you speak.",
      value: "BRAIN_URL={brain_url} bash ~/brain-engine/ops/scripts/hex-to-brain.sh",
    },
  ],
};

const ARTICLES: MockPlugin = {
  name: "saved-articles",
  title: "Saved articles",
  does: "Adds each article you save in your reading app as a resource.",
  reads: "The articles you save in your reading app",
  changes: "Adds a resource for each article",
  needs: "The address of your reading list, and a key from your reading app",
  now: "Each article you save in your reading app is added to your brain as a resource.",
  stops:
    "New articles are not added. The resources it added stay in your brain. Your home server keeps the address and the key for the next time.",
  safe: "The resources it added stay in your brain.",
  on: false,
  setup: [
    {
      key: "list_url",
      label: "Reading list address",
      kind: "text",
      help: "Copy it from the Share menu of your reading app. It starts with https://.",
    },
    {
      key: "app_key",
      label: "Reading app key",
      kind: "secret",
      help: "Make this key in the settings of your reading app. It stays on your home server.",
    },
  ],
};

function signInPlugin(name: string, icon: PhosphorIcon, reads: string): MockPlugin {
  return {
    name: name.toLowerCase(),
    title: name,
    icon,
    does: `Reads ${reads} you link in a to-do or a note.`,
    reads: `Only ${reads} you link`,
    changes: "Puts the to-dos and notes it finds in Inbox for you to check",
    needs: `A ${name} account, and the helper on your home server`,
    now: "",
    stops: "",
    signIn: `You sign in on the ${name} site and copy no key`,
    setup: [],
    on: false,
  };
}

const PLANNED = [
  signInPlugin("Google", GoogleLogoIcon, "the Meet calls and Calendar events"),
  signInPlugin("Slack", SlackLogoIcon, "the Slack threads"),
  signInPlugin("Figma", FigmaLogoIcon, "the Figma pages"),
];

const CONNECTED_CALENDAR = { ...CALENDAR, on: true };

const HEX_WITH_BAD_ADDRESS: MockPlugin = {
  ...HEX,
  on: true,
  setup: HEX.setup.map((field) =>
    field.key === "brain_url" ? { ...field, value: "home-server:8787" } : field,
  ),
};

export const PLUGIN_SETS: Record<string, MockPlugin[]> = {
  used: [CONNECTED_CALENDAR, { ...HEX, on: true }, ARTICLES, ...PLANNED],
  fresh: [CALENDAR, HEX, ...PLANNED],
  fix: [CONNECTED_CALENDAR, HEX_WITH_BAD_ADDRESS, ARTICLES, ...PLANNED],
};
