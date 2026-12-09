import {
  FigmaLogoIcon,
  GlobeIcon,
  SlackLogoIcon,
  VideoCameraIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import type { StoredNote } from "@/lib/notes/model.ts";

export interface OutsideLink {
  tool: string;
  icon: PhosphorIcon;
  title: string;
  url: string;
  line: string;
  read?: string;
}

export const SUBJECT: StoredNote = {
  path: "projects/checkout-redesign.md",
  type: "Project",
  title: "Checkout redesign",
  description: "New checkout for the shop, live by the end of January.",
  tags: [],
  status: "active",
  modified: "2026-12-08",
  meta: {},
  body: "",
  hash: "mock",
};

export const FIGMA: OutsideLink = {
  tool: "Figma",
  icon: FigmaLogoIcon,
  title: "Checkout flow",
  url: "https://www.figma.com/design/k3Xa9/Checkout-flow",
  line: "Check the new address step in [Figma: Checkout flow](https://www.figma.com/design/k3Xa9/Checkout-flow)",
  read: "2 Dec",
};

export const MEET: OutsideLink = {
  tool: "Meet",
  icon: VideoCameraIcon,
  title: "Checkout weekly",
  url: "https://meet.google.com/qpr-wxkd-tna",
  line: "Send the price table Lena asked for in [Meet: Checkout weekly](https://meet.google.com/qpr-wxkd-tna)",
  read: "4 Dec",
};

export const SLACK: OutsideLink = {
  tool: "Slack",
  icon: SlackLogoIcon,
  title: "#checkout-team",
  url: "https://shop-team.slack.com/archives/C04K2/p1733",
  line: "Answer Omar about the coupon field in [#checkout-team](https://shop-team.slack.com/archives/C04K2/p1733)",
};

export const PLAIN: OutsideLink = {
  tool: "docs.stripe.com",
  icon: GlobeIcon,
  title: "Stripe checkout guide",
  url: "https://docs.stripe.com/payments/checkout",
  line: "Read the [Stripe checkout guide](https://docs.stripe.com/payments/checkout)",
};

export const LINKS = [FIGMA, MEET, SLACK, PLAIN];
const KNOWN = new Set(["Figma", "Meet", "Slack"]);

export function fromLabel(link: OutsideLink): string | undefined {
  return KNOWN.has(link.tool) ? `From ${link.tool}` : undefined;
}

export function keyLabel(link: OutsideLink): string | undefined {
  if (link.read || !KNOWN.has(link.tool)) return undefined;
  return `Needs a ${link.tool} key to read`;
}

export function readLabel(link: OutsideLink): string {
  if (link.read) return link.read;
  return keyLabel(link) ?? "Web page";
}
