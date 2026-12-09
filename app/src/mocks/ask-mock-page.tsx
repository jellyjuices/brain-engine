import type { ReactNode } from "react";

const COLUMN = { display: "flex", flexDirection: "column", gap: "var(--space-lg)" } as const;

export const RESULTS = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-sm)",
} as const;

export function MockPage({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div style={{ maxWidth: "var(--layout-max-width)" }}>
      <div style={COLUMN}>
        {header}
        {children}
      </div>
    </div>
  );
}
