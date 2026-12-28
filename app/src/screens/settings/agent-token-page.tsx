import { useState } from "react";
import { AgentTokenList } from "@/components/agent-token/agent-token-list.tsx";
import { NewTokenButton } from "@/components/agent-token/new-token-button.tsx";
import { copy } from "@/content/index.ts";
import { makeAgentToken } from "@/lib/sync/agent-api.ts";
import { AgentGate } from "./agent-gate.tsx";
import type { SettingsState } from "./use-settings.ts";

const words = copy.setup.agent;

function AgentToken() {
  const [token, setToken] = useState<string>();

  async function make() {
    const made = await makeAgentToken();
    if (made.ok) setToken(made.data.token);
    return made;
  }

  return (
    <>
      <AgentTokenList
        label={words.details}
        address={`${location.origin}/mcp`}
        token={token}
        once={words.tokenOnce}
      />
      {!token && <NewTokenButton onMake={make} />}
    </>
  );
}

export function AgentTokenPage({ settings }: { settings: SettingsState }) {
  return <AgentGate settings={settings}>{() => <AgentToken />}</AgentGate>;
}
