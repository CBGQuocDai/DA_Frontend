import { Sparkles } from "lucide-react";

export function ChapterChatButton({
  chapterTitle,
  onClick,
  disabled,
}: {
  chapterTitle: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Hỏi AI về ${chapterTitle}`}
      title="Hỏi đáp nội dung chương"
      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-rose-100 bg-rose-50 px-2.5 text-[11px] font-semibold text-accent transition-colors hover:border-rose-200 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Sparkles size={14} />
      <span>Hỏi AI</span>
    </button>
  );
}
