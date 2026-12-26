import styles from "./todo-row.module.css";

export interface TodoRowOpenProps {
  title: string;
  href?: string;
  current?: boolean;
  disabled?: boolean;
  onOpen?: () => void;
}

export function TodoRowOpen({ title, href, current, disabled, onOpen }: TodoRowOpenProps) {
  const openPage = current ? "page" : undefined;
  if (href)
    return (
      <a
        className={styles.open}
        href={href}
        aria-label={title}
        aria-current={openPage}
        draggable={false}
      />
    );
  if (!onOpen) return null;
  return (
    <button
      type="button"
      className={styles.open}
      aria-label={title}
      aria-current={openPage}
      onClick={onOpen}
      disabled={disabled}
    />
  );
}
