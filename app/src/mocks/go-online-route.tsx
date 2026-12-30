import { DevicesIcon, HouseLineIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import type { ReactNode } from "react";
import { CloudflareIcon } from "@/components/icon/cloudflare-icon.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import styles from "./go-online-mock.module.css";

interface StopProps {
  icon: ReactNode;
  name: string;
  role: string;
  home?: boolean;
}

function Stop({ icon, name, role, home }: StopProps) {
  return (
    <div className={clsx(styles.stop, home && styles.isHome)}>
      <span className={styles.badge}>{icon}</span>
      <p className={styles.name}>
        {name}
        <span className={styles.role}>{role}</span>
      </p>
    </div>
  );
}

export function GoOnlineRoute() {
  const words = ONLINE_WORDS.route;
  return (
    <div role="img" aria-label={words.label} className={styles.route}>
      <Stop icon={<Icon icon={DevicesIcon} />} name={words.devices} role={words.devicesRole} />
      <span className={styles.link} />
      <Stop icon={<CloudflareIcon />} name={words.cloudflare} role={words.cloudflareRole} />
      <span className={clsx(styles.link, styles.isSecond)} />
      <Stop icon={<Icon icon={HouseLineIcon} />} name={words.server} role={words.serverRole} home />
    </div>
  );
}
