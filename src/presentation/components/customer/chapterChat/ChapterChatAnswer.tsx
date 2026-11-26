import type { ReactNode } from "react";

/** Small text-only formatting subset: never render model HTML, links or executable markup. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold text-slate-900">
        {part.slice(2, -2)}
      </strong>
    ) : part.startsWith("`") && part.endsWith("`") ? (
      <code key={index} className="rounded bg-slate-100 px-1 py-0.5 text-xs">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

export function ChapterChatAnswer({ text }: { text: string }) {
  return (
    <div className="space-y-2 break-words text-sm leading-7 text-slate-700 [overflow-wrap:anywhere]">
      {text.split(/\n\s*\n/).map((block, index) => {
        const lines = block.split("\n");
        if (lines.every((line) => /^\s*[-*]\s+/.test(line)))
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {lines.map((line, i) => (
                <li key={i}>{inline(line.replace(/^\s*[-*]\s+/, ""))}</li>
              ))}
            </ul>
          );
        if (lines.every((line) => /^\s*\d+[.)]\s+/.test(line)))
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5">
              {lines.map((line, i) => (
                <li key={i}>{inline(line.replace(/^\s*\d+[.)]\s+/, ""))}</li>
              ))}
            </ol>
          );
        return (
          <p key={index} className="whitespace-pre-wrap">
            {inline(block.replace(/^#{1,6}\s+/gm, ""))}
          </p>
        );
      })}
    </div>
  );
}
