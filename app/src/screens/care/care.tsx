import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { CARE_CALL, CARE_TEXT } from "@/lib/platform/care.ts";
import { copy } from "@/content/index.ts";

export function CareScreen() {
  return (
    <>
      <PageHeader title={copy.care.title} fallback="/" />
      <Panel>
        <Button block href={CARE_CALL}>
          {copy.care.call}
        </Button>
        <Button block variant="outlined" href={CARE_TEXT}>
          {copy.care.text}
        </Button>
      </Panel>
    </>
  );
}
