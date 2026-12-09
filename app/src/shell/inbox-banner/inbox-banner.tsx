import styles from "./inbox-banner.module.css";
import { Banner } from "@/components/banner/banner.tsx";
import { navigate } from "@/lib/platform/router.ts";
import { SORT_SCREEN } from "@/shell/places.ts";
import { useInbox } from "@/hooks/use-inbox.ts";
import { copy } from "@/content/index.ts";

export function InboxBanner() {
  const { count } = useInbox();
  if (count === 0) return null;
  return (
    <div className={styles.inboxBanner}>
      <Banner
        message={copy.nav.toSort(count)}
        actionLabel={copy.nav.sort}
        onAction={() => navigate(SORT_SCREEN)}
      />
    </div>
  );
}
