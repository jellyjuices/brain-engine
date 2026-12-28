import { useEffect, useState } from "react";
import { copy } from "@/content/index.ts";
import { api } from "@/lib/sync/api.ts";

interface LookAnswer {
  look?: { brand?: { name?: string } } | null;
}

export function useBrainName(): string {
  const [brain, setBrain] = useState<string>(copy.common.appName);

  useEffect(() => {
    void api<LookAnswer>("/api/look", { quiet401: true }).then((res) => {
      const known = res.ok && res.data.look?.brand?.name;
      if (known) setBrain(known);
    });
  }, []);

  return brain;
}
