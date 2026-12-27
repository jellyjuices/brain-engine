import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { pagePath, useShownPage, type PageId } from "./page-ids.ts";

export type OpenRowProps = { page: PageId } & Pick<
  ListRowProps,
  "icon" | "title" | "sub" | "variant"
>;

export function OpenRow({ page, ...row }: OpenRowProps) {
  const shown = useShownPage();
  const isOpen = shown === page || !!shown?.startsWith(`${page}/`);
  return <ListRow {...row} chevron current={isOpen} href={pagePath(page)} />;
}
