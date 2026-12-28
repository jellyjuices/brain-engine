import { useBrainName } from "@/hooks/use-brain-name.ts";
import { HomeTipCard } from "./home-tip-card.tsx";

export function BrainHomeTip({ onClose }: { onClose: () => void }) {
  return <HomeTipCard brain={useBrainName()} onClose={onClose} />;
}
