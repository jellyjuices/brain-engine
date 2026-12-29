import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";
import { mixGlow } from "@/lib/design/area-mix.ts";
import { PageBack } from "./page-back.tsx";
import { PageHeading } from "./page-heading.tsx";
import styles from "./page-header.module.css";

export type PageHeaderProps = {
  title?: string;
  kicker?: string;
  saveState?: string;
  sub?: string;
  action?: ReactNode;
  glow?: boolean;
  wrap?: boolean;
  children?: ReactNode;
  areas?: string[];
  fallback?: string;
  onBack?: () => void;
  backLabel?: string;
  onRename?: (title: string) => void;
  onTitleInput?: (title: string) => void;
  titleLabel?: string;
  titleHint?: string;
};

function glowStyle(areas?: string[]): CSSProperties | undefined {
  return areas?.length ? ({ "--page-glow": mixGlow(areas) } as CSSProperties) : undefined;
}

export function PageHeader({
  action,
  glow = true,
  wrap = false,
  children,
  areas,
  fallback,
  onBack,
  backLabel,
  ...heading
}: PageHeaderProps) {
  return (
    <header
      className={clsx(styles.pageHeader, glow && styles.glow, wrap && styles.wrap)}
      style={glowStyle(areas)}
    >
      <div className={styles.top}>
        <PageBack fallback={fallback} label={backLabel} onBack={onBack} />
        <PageHeading {...heading} />
        {action && <div className={styles.action}>{action}</div>}
      </div>
      {children && <div className={styles.below}>{children}</div>}
    </header>
  );
}
