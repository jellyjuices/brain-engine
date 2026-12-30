import { useState } from "react";
import { CheckIcon, DownloadSimpleIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { saveFile } from "@/lib/platform/save-file.ts";
import { failureText, fetchClaudeFile } from "@/lib/sync/agent-api.ts";

const words = copy.setup.agent;

export function ClaudeFileRow() {
  const [status, setStatus] = useState<"idle" | "busy" | "saved">("idle");
  const saved = status === "saved";

  async function download() {
    setStatus("busy");
    const res = await fetchClaudeFile();
    if (res.ok) {
      saveFile(res.data);
      return setStatus("saved");
    }
    setStatus("idle");
    toast(failureText(res), { tone: "error" });
  }

  return (
    <ListRow
      title={words.claudeFile}
      sub={words.claudeFileName}
      end={
        <Button
          type="button"
          variant="outlined"
          size="sm"
          icon={saved ? CheckIcon : DownloadSimpleIcon}
          busy={status === "busy"}
          onClick={() => void download()}
        >
          {saved ? words.claudeDownloaded : words.claudeDownload}
        </Button>
      }
    />
  );
}
