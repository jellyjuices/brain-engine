import { vi } from "vitest";
import type { PullJob } from "@/lib/sync/pull-jobs.ts";

export const FIGMA_URL = "https://www.figma.com/design/k3Xa9/Checkout-flow";
const SLACK_URL = "https://shop-team.slack.com/archives/C04K2/p1733";
export const FIGMA_LINE = `Check the new address step in [Figma: Checkout flow](${FIGMA_URL})`;
export const SLACK_LINE = `Answer Omar about the coupon field in [#checkout-team](${SLACK_URL})`;
export const PLAIN_LINE =
  "Read the [Stripe checkout guide](https://docs.stripe.com/payments/checkout)";

export const figmaRead: PullJob = {
  id: "7f3a9c21",
  kind: "pull",
  url: FIGMA_URL,
  state: "done",
  finished: "2026-12-02T10:14:00",
};

export const slackNoKey: PullJob = {
  id: "4b8e0d55",
  kind: "pull",
  url: SLACK_URL,
  state: "done",
  reason: "Not read",
  finished: "2026-12-04T08:30:00",
};

interface Call {
  url: string;
  body: unknown;
}

export function jobsServer(jobs: PullJob[], retry: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url === "/api/jobs") return Response.json({ helper: "on", jobs });
      if (url === "/api/jobs/retry") return retry();
      throw new TypeError("offline");
    }),
  );
  return {
    sent: (url: string) => calls.filter((c) => c.url === url).map((c) => c.body),
  };
}

export function retried() {
  return Response.json({ job: { ...figmaRead, state: "waiting" } });
}
