import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { UpdateRead, UpdateStatus } from "@/lib/sync/update-api.ts";
import { checkedText, type HomeView } from "@/lib/sync/update-view.ts";
import { askUpdateSheet, whatsNewSheet } from "./update-notes-sheet.tsx";
import type { UpdateState } from "./use-update.ts";

export interface VersionRowsProps {
  view: Extract<HomeView, { kind: "git" | "ready" | "done" | "idle" }>;
  read: UpdateRead;
  update: UpdateState;
}

function ReadyRow({ to, notes, onUpdate }: { to: string; notes?: string; onUpdate: () => void }) {
  async function ask() {
    if (await askUpdateSheet(to, notes)) onUpdate();
  }

  return (
    <ListRow
      title={copy.settings.updateReady}
      sub={notes ? copy.settings.updateReadyHint(to) : copy.settings.version(to)}
      chevron
      onClick={() => void ask()}
    />
  );
}

function DoneRow({ to, notes }: { to: string; notes?: string }) {
  return (
    <ListRow
      title={copy.settings.updated(to)}
      sub={notes && copy.settings.updatedHint}
      end={<Icon icon={CheckIcon} />}
      chevron={!!notes}
      onClick={notes ? () => void whatsNewSheet(to, notes) : undefined}
    />
  );
}

function CheckRow({ title, read, update }: { title: string } & Omit<VersionRowsProps, "view">) {
  const { checking, checkProblem, check } = update;
  return (
    <ListRow
      title={title}
      sub={checking ? copy.settings.checking : (checkProblem ?? checkedText(read))}
      end={
        <Button variant="outlined" size="sm" busy={checking} onClick={check}>
          {copy.settings.checkNow}
        </Button>
      }
    />
  );
}

function latestTitle({ latest, ready }: UpdateStatus): string {
  return ready && latest ? copy.settings.versionOut(latest) : copy.settings.latestVersion;
}

export function VersionRows({ view, read, update }: VersionRowsProps) {
  const { current, latest, notes } = read.status;
  const version = copy.settings.version(current);
  if (view.kind === "git")
    return (
      <List>
        <ListRow title={version} sub={copy.settings.gitCheckout} />
        <CheckRow title={latestTitle(read.status)} read={read} update={update} />
      </List>
    );
  return (
    <List>
      {view.kind === "ready" && (
        <ReadyRow to={view.to} notes={notes} onUpdate={() => update.update(view.to)} />
      )}
      {view.kind === "done" && (
        <DoneRow to={view.to} notes={latest === view.to ? notes : undefined} />
      )}
      <CheckRow title={version} read={read} update={update} />
    </List>
  );
}
