import type { ReactNode } from "react";
import { SectionHeader } from "@/components/section-header/section-header.tsx";

export function FileSection({
  title,
  count,
  pending,
  children,
}: {
  title: string;
  count?: number;
  pending?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <SectionHeader title={title} count={pending ? undefined : count} />
      {pending ?? children}
    </section>
  );
}
