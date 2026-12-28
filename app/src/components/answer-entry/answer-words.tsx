import { InlineText } from "@/components/markdown/inline-text.tsx";
import { copy } from "@/content/index.ts";
import { inline } from "@/lib/notes/inline-tokens.ts";
import { noteHref } from "@/lib/notes/model.ts";

export function AnswerWords({ text, raw, from }: { text: string; raw?: string; from: string }) {
  return (
    <>
      <InlineText tokens={inline(text, from)} />
      {raw && (
        <>
          {" ("}
          <a href={noteHref(raw)}>{copy.ask.raw}</a>
          {")"}
        </>
      )}
    </>
  );
}
