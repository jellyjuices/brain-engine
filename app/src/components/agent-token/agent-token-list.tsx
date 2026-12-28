import type { ReactNode } from "react";
import { CopyRow } from "@/components/copy-row/copy-row.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";

const words = copy.setup.agent;

export interface AgentTokenListProps {
  label: string;
  address: string;
  token?: string;
  file?: ReactNode;
  once?: string;
}

export function AgentTokenList({ label, address, token, file, once }: AgentTokenListProps) {
  return (
    <List label={label}>
      {file}
      <CopyRow title={words.address} value={address} />
      {token ? (
        <CopyRow title={words.token} value={token} />
      ) : (
        <ListRow title={words.token} sub={words.tokenKept} />
      )}
      {token && once && <ListRow title={once} />}
    </List>
  );
}
