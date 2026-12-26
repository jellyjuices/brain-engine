import styles from "./inbox-banner.module.css";
import { Banner } from "@/components/banner/banner.tsx";
import { useRefusedItems } from "@/hooks/use-outbox-items.ts";
import { navigate } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";

export function RefusedBanner() {
  const count = useRefusedItems().length;
  if (count === 0) return null;
  return (
    <div className={styles.inboxBanner}>
      <Banner
        tone="alert"
        message={copy.sync.couldNotSync(count)}
        count={count}
        actionLabel={copy.common.getDetails}
        onAction={() => navigate("unsynced")}
      />
    </div>
  );
}
