export const GOOD_CODE = "7KQM4TXB";
export const OLD_CODE = "R2HW9CNE";
export const BUSY_CODE = "M6PA3VJD";
export const PASSWORD = "maple river 42";
export const DEVICE_ID = "0b0f6a52-6d0e-4c0b-9a51-3f1d2f6a7c11";

type Fault = "offline" | "lost";

interface Answer {
  status: number;
  body: Record<string, unknown>;
}

const CLAIM = { id: DEVICE_ID, symbols: ["boat", "cat", "key", "sun"], expires_in: 120 };

const NOT_LINKED: Answer = { status: 401, body: { error: "Pair this device first" } };
const LOCKED: Answer = { status: 401, body: { error: "This brain is locked" } };

export class FakeWorker {
  pairing = true;
  linked = false;
  unlocked = false;
  offline = false;
  password = PASSWORD;
  nameFault: Fault | null = null;
  approval: "waiting" | "approved" | "gone" = "approved";
  device = { type: "", name: "" };
  calls: string[] = [];

  fetch = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const call = `${init.method} ${path}`;
    if (this.offline) throw new TypeError("offline");
    this.calls.push(call);
    const body = JSON.parse((init.body as string | undefined) ?? "{}") as Record<string, string>;
    const { status, body: sent } = this.answer(call, body);
    return new Response(JSON.stringify(sent), { status });
  };

  deleteDevice() {
    this.linked = false;
    this.unlocked = false;
  }

  private answer(call: string, body: Record<string, string>): Answer {
    if (call === "POST /api/pair") return this.pair(body);
    if (call === "GET /api/pair/claim") return this.claimStatus();
    if (this.pairing && !this.linked) return NOT_LINKED;
    return this.answerLinked(call, body);
  }

  private answerLinked(call: string, body: Record<string, string>): Answer {
    if (call === "GET /api/unlock") return { status: 200, body: { unlocked: this.unlocked } };
    if (call === "POST /api/unlock") return this.unlock(body);
    if (call === `PATCH /api/devices/${DEVICE_ID}`) return this.rename(body.name!);
    if (!this.unlocked) return LOCKED;
    if (call === "GET /api/devices")
      return { status: 200, body: { devices: [{ id: DEVICE_ID, current: this.linked }] } };
    return { status: 200, body: { look: { brand: { name: "Ottilie" } } } };
  }

  private claimStatus(): Answer {
    if (this.approval === "waiting") return { status: 200, body: { state: "waiting", ...CLAIM } };
    if (this.approval === "gone") return { status: 200, body: { state: "gone" } };
    this.linked = true;
    return { status: 200, body: { state: "approved", id: DEVICE_ID } };
  }

  private pair({ code = "", type = "", name = "" }): Answer {
    const letters = code.replace(" ", "");
    if (letters === BUSY_CODE) return { status: 429, body: { error: "Too many tries" } };
    if (letters !== GOOD_CODE)
      return { status: 400, body: { code: letters === OLD_CODE ? "expired" : "wrong" } };
    this.device = { type, name };
    return { status: 200, body: CLAIM };
  }

  private unlock({ password }: Record<string, string>): Answer {
    if (password !== this.password)
      return { status: 401, body: { error: "That password is not right" } };
    this.unlocked = true;
    return { status: 200, body: { unlocked: true } };
  }

  private rename(name: string): Answer {
    const fault = this.nameFault;
    this.nameFault = null;
    if (fault === "offline") throw new TypeError("offline");
    if (!this.unlocked) return LOCKED;
    this.device.name = name;
    if (fault === "lost") throw new TypeError("offline");
    return { status: 200, body: { renamed: true } };
  }
}
