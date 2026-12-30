import { ArrowLeftIcon } from "@/components/icons/phosphor/index.ts";
import { back } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import styles from "./page-header.module.css";

type PageBackProps = {
  fallback?: string;
  label?: string;
  onBack?: () => void;
};

export function PageBack({ fallback, label = copy.common.back, onBack }: PageBackProps) {
  if (!onBack && fallback === undefined) return null;
  return (
    <IconButton
      icon={ArrowLeftIcon}
      label={label}
      className={styles.back}
      onClick={onBack ?? (() => back(fallback))}
    />
  );
}
