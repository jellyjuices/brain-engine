import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { DevicesGroup } from "./devices-group.tsx";
import { ONLINE_WORDS, type OnlineScene } from "./go-online-data.ts";
import { GoOnlineWizard } from "./go-online-wizard.tsx";
import { BRAIN } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export function GoOnlineFlow({ scene }: { scene: OnlineScene }) {
  const [open, setOpen] = useState(scene !== "settings");
  const [host, setHost] = useState<string | null>(null);

  const [run, setRun] = useState(0);

  function close(message?: string) {
    setOpen(false);
    if (message) toast(message);
  }

  function finish() {
    setRun(run + 1);
    close(ONLINE_WORDS.online(BRAIN.name));
  }

  return (
    <>
      <div hidden={!open} className={styles.keep}>
        <GoOnlineWizard
          key={run}
          scene={scene}
          onSkip={() => close(ONLINE_WORDS.signIn.skipped)}
          onLeave={() => close()}
          onOnline={setHost}
          onFinish={finish}
        />
      </div>
      {!open && (
        <>
          <PageHeader title={copy.settings.title} />
          <SectionHeader title={copy.settings.homeServer} />
          <List>
            <ListRow
              title={ONLINE_WORDS.title}
              sub={host ? ONLINE_WORDS.onAt(host) : ONLINE_WORDS.notSetUp}
              chevron
              onClick={() => setOpen(true)}
            />
          </List>
          {host && <DevicesGroup scene="one" host={host} />}
        </>
      )}
    </>
  );
}
