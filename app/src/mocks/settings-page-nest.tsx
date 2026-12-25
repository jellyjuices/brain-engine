import { createContext, use, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import styles from "./settings-page-nest.module.css";

export interface NestedPage {
  title: string;
  sub?: string;
  parent?: string;
  action?: ReactNode;
  body: ReactNode;
}

export type PageTree = Record<string, NestedPage>;

export interface PageNav {
  trail: string[];
  open: (page: string) => void;
  back: () => void;
}

export interface NestedPagesProps {
  pages: PageTree;
  root: string;
  besideRoot?: string;
  onLeave?: () => void;
}

const PageNavContext = createContext<PageNav | null>(null);

export function usePageNav(): PageNav {
  const nav = use(PageNavContext);
  if (!nav) throw new Error("usePageNav needs a NestedPages parent");
  return nav;
}

function trailTo(pages: PageTree, root: string, page: string): string[] {
  const trail = [page];
  while (trail[0] !== root) trail.unshift(pages[trail[0]!]?.parent ?? root);
  return trail;
}

export function OpenRow({ page, ...row }: { page: string } & Omit<ListRowProps, "onClick">) {
  const { trail, open } = usePageNav();
  return <ListRow {...row} chevron current={trail.includes(page)} onClick={() => open(page)} />;
}

function PageView({
  page,
  glow,
  onBack,
}: {
  page: NestedPage;
  glow?: boolean;
  onBack?: () => void;
}) {
  return (
    <>
      <PageHeader
        title={page.title}
        sub={page.sub}
        action={page.action}
        glow={glow}
        onBack={onBack}
      />
      <div className={styles.body}>{page.body}</div>
    </>
  );
}

export function NestedPages({ pages, root, besideRoot, onLeave }: NestedPagesProps) {
  const wide = useShellLayout() === "wide" && besideRoot !== undefined;
  const [picked, setPicked] = useState(root);
  const places = useRef<Record<string, number>>({});
  const goal = useRef<number | null>(null);
  const view = useRef<HTMLDivElement>(null);

  const known = pages[picked] ? picked : root;
  const shown = wide && known === root ? besideRoot : known;
  const trail = trailTo(pages, root, shown);
  const parent = trail.at(-2);

  useLayoutEffect(() => {
    if (goal.current === null) return;
    view.current?.focus({ preventScroll: true });
    window.scrollTo(0, goal.current);
    goal.current = null;
  }, [shown]);

  function move(next: string, top: number) {
    if (next === shown) return;
    places.current[shown] = window.scrollY;
    goal.current = top;
    setPicked(next);
  }

  function back() {
    if (parent) move(parent, places.current[parent] ?? 0);
  }

  const goesUp = trail.length > (wide ? 2 : 1);
  return (
    <PageNavContext value={{ trail, open: (page) => move(page, 0), back }}>
      <div className={wide ? styles.wide : undefined}>
        {wide && (
          <div className={styles.side}>
            <PageView page={pages[root]!} onBack={onLeave} />
          </div>
        )}
        <div key={shown} ref={view} tabIndex={-1} className={styles.page}>
          <PageView
            page={pages[shown]!}
            glow={!wide}
            onBack={goesUp ? back : wide ? undefined : onLeave}
          />
        </div>
      </div>
    </PageNavContext>
  );
}
