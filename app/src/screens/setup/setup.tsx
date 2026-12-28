import { useRoute } from "@/hooks/use-route.ts";
import { LinkAgent } from "./agent/link-agent.tsx";
import { FirstSetup } from "./first-setup.tsx";

export function SetupScreen() {
  return useRoute().rest === "agent" ? <LinkAgent /> : <FirstSetup />;
}
