import { vi } from "vitest";
import { reply } from "../../shell/shell-setup.tsx";

export const DEVICES_NOW = new Date("2026-11-05T15:00:00Z");

interface StoredDevice {
  id: string;
  name: string;
  type: string | null;
  created_at: number;
  last_seen: number;
  current: boolean;
}

function seconds(iso: string): number {
  return Date.parse(iso) / 1000;
}

export function stored(id: string, name: string, over: Partial<StoredDevice> = {}): StoredDevice {
  return {
    id,
    name,
    type: "laptop",
    created_at: seconds("2026-10-03T15:00:00Z"),
    last_seen: seconds("2026-11-04T15:00:00Z"),
    current: false,
    ...over,
  };
}

export const LAPTOP = stored("5e0c1c52-laptop", "Work laptop");
export const PHONE = stored("9b1f7a31-phone", "Pocket phone", {
  type: "phone",
  last_seen: seconds("2026-11-05T14:00:00Z"),
  current: true,
});

export const TABLET_CLAIM = {
  id: "c41d2e90-tablet",
  name: "Kitchen tablet",
  type: "tablet",
  symbols: ["boat", "cat", "key", "sun"],
};

type Fault = "offline" | number;

export class FakeDevices {
  devices = [LAPTOP, PHONE];
  claims: (typeof TABLET_CLAIM)[] = [];
  fault: Fault | null = null;
  sent: string[] = [];

  constructor(devices?: StoredDevice[]) {
    if (devices) this.devices = devices;
    vi.stubGlobal("fetch", this.fetch);
  }

  fetch = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const method = init.method ?? "GET";
    const other = this.answerOtherRoute(method, path);
    if (other) return other;
    if (method !== "GET") this.sent.push(`${method} ${path} ${String(init.body ?? "")}`.trim());
    if (this.fault === "offline") throw new TypeError("offline");
    if (this.fault) return reply(this.fault, { error: "No answer" });
    return this.answer(method, path.split("/")[3], init.body);
  };

  private answerOtherRoute(method: string, path: string): Response | null {
    if (path === "/api/inbox") return reply(200, { path: "inbox/2026-11-05-call-the-vet.md" });
    if (path === "/api/pair/code") return reply(200, { code: "7KQM4TXB", expires_in: 600 });
    if (path === "/api/pair/claims") return reply(200, { claims: this.claims });
    if (path.startsWith("/api/pair/claims/")) return this.answerClaim(method, path);
    if (!path.startsWith("/api/devices")) return reply(404);
    return null;
  }

  private answerClaim(method: string, path: string): Response {
    const claim = this.claims.find(({ id }) => path.endsWith(`/${id}`));
    if (!claim) return reply(404, { error: "No such request" });
    if (this.fault) return reply(500, { error: "No answer" });
    this.claims = this.claims.filter((other) => other !== claim);
    if (method === "POST") this.devices = [...this.devices, stored(claim.id, claim.name)];
    return reply(200, { id: claim.id });
  }

  private answer(method: string, id: string | undefined, body: RequestInit["body"]): Response {
    if (method === "DELETE") this.devices = this.devices.filter((one) => one.id !== id);
    if (method === "PATCH") {
      const { name } = JSON.parse(String(body)) as { name: string };
      this.devices = this.devices.map((one) => (one.id === id ? { ...one, name } : one));
    }
    return reply(200, method === "GET" ? { devices: this.devices } : { id });
  }
}
