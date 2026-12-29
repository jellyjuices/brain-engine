import type { PairSymbol } from "@shared/pairing/symbols.ts";
import type { DeviceType } from "@/lib/notes/kinds.ts";
import { api, type ApiResult } from "./api.ts";

const CLAIMS = "/api/pair/claims";

export interface DeviceClaim {
  id: string;
  name: string;
  type: DeviceType;
  symbols: PairSymbol[];
}

interface ClaimsAnswer {
  claims?: (Omit<DeviceClaim, "type"> & { type: DeviceType | null })[];
}

export async function fetchClaims(): Promise<DeviceClaim[] | null> {
  const res = await api<ClaimsAnswer>(CLAIMS);
  if (!res.ok || !res.data.claims) return null;
  return res.data.claims.map((claim) => ({ ...claim, type: claim.type ?? "laptop" }));
}

export function answerClaim(id: string, answer: "approve" | "refuse"): Promise<ApiResult> {
  return api(`${CLAIMS}/${encodeURIComponent(id)}`, {
    method: answer === "approve" ? "POST" : "DELETE",
  });
}
