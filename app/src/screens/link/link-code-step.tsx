import { useId } from "react";
import { copy } from "@/content/index.ts";
import { LinkCodeField } from "./link-code-field.tsx";
import page from "./link-page.module.css";

export interface LinkCodeStepProps {
  code: string;
  checking: boolean;
  onType: (typed: string) => void;
}

export function LinkCodeStep({ code, checking, onType }: LinkCodeStepProps) {
  const status = useId();
  return (
    <div className={page.fields}>
      <LinkCodeField code={code} checking={checking} describedBy={status} onType={onType} />
      <p id={status} role="status" className={page.status}>
        {checking && copy.pairing.checking}
      </p>
    </div>
  );
}
