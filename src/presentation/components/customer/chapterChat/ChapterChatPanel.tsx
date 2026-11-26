"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  LoaderCircle,
  MessageCircle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import type { Chapter } from "@/src/shared/types";
import type { ChapterChatMessage } from "@/src/domain/customer/chapterChat";
import { ROUTES } from "@/src/shared/constants";
import {
  canRetryChapterChatMessage,
  isChapterChatProcessing,
  MAX_CHAPTER_CHAT_QUESTION_LENGTH,
} from "@/src/domain/customer/chapterChat";
import { chapterChatErrorMessage } from "@/src/presentation/utils/customer/chapterChatErrorMessage";
import { useChapterChat } from "@/src/presentation/hooks/customer/useChapterChat";
import { ChapterChatAnswer } from "./ChapterChatAnswer";

interface Props {
  bookId: number;
  bookTitle: string;
  chapter: Chapter;
  isUnlocked: boolean;
  isAccessLoading: boolean;
  onClose: () => void;
  onBuy: () => void;
  playback?: { title: string; isPlaying: boolean; toggle: () => void };
}
const button =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45";
const prompts = [
  "Tóm tắt 5 ý chính của chương",
  "Giải thích nội dung chương dễ hiểu hơn",
  "Cho tôi một ví dụ minh họa",
];
const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));

export default function ChapterChatPanel(props: Props) {
  const { auth, state, controller } = useChapterChat(
    props.bookId,
    props.chapter.id,
    props.isUnlocked && !props.isAccessLoading,
  );
  const isCustomer = auth.user?.role === "CUSTOMER";
  return (
    <Dialog open onClose={props.onClose} className="relative z-[70]">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px] transition-opacity duration-200 data-[closed]:opacity-0 motion-reduce:transition-none"
      />
      <div className="fixed inset-0 flex justify-end sm:p-3">
        <DialogPanel
          transition
          className="flex h-full max-h-[100dvh] w-full flex-col overflow-hidden border-l border-rose-100 bg-white shadow-2xl transition duration-200 data-[closed]:translate-x-full sm:max-w-[570px] sm:rounded-3xl sm:border motion-reduce:transition-none"
        >
          <header className="shrink-0 border-b border-slate-100 px-5 pb-4 pt-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-orange-50 text-accent">
                <Sparkles size={23} />
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-lg font-extrabold tracking-tight text-slate-900">
                  Cùng hiểu sâu hơn
                </DialogTitle>
              </div>
              <button
                type="button"
                onClick={props.onClose}
                aria-label="Đóng hỏi đáp AI"
                className={`${button} w-10 px-0 text-slate-400 hover:bg-slate-100 hover:text-slate-800`}
              >
                <X size={21} />
              </button>
            </div>
            <div className="mt-4 flex gap-2.5 rounded-xl border border-rose-100 bg-rose-50/60 px-3 py-2.5">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="truncate text-[11px] text-slate-500">
                  {props.bookTitle}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-5 text-slate-800">
                  {state.conversation?.chapterTitle ?? props.chapter.title}
                </p>
              </div>
            </div>
            {props.playback && (
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <span className="min-w-0 flex-1 truncate">
                  {props.playback.isPlaying ? "Đang nghe" : "Đang tạm dừng"}:{" "}
                  {props.playback.title}
                </span>
                <button
                  type="button"
                  className={`${button} h-9 min-h-9 bg-slate-100 px-2.5 text-slate-700 hover:bg-rose-50 hover:text-accent`}
                  onClick={props.playback.toggle}
                  aria-label={
                    props.playback.isPlaying
                      ? "Tạm dừng sách trong khi hỏi AI"
                      : "Tiếp tục nghe sách trong khi hỏi AI"
                  }
                >
                  {props.playback.isPlaying ? (
                    <Pause size={15} />
                  ) : (
                    <Play size={15} />
                  )}
                  <span>
                    {props.playback.isPlaying ? "Tạm dừng" : "Nghe tiếp"}
                  </span>
                </button>
              </div>
            )}
          </header>

          {!auth.isReady || props.isAccessLoading ? (
            <Feedback
              loading
              title="Đang kiểm tra tài khoản và quyền truy cập…"
            />
          ) : !auth.user ? (
            <Feedback
              title="Hỏi đáp cùng trợ lý AI"
              message="Đăng nhập để giải thích nội dung chương, đặt câu hỏi và lưu lại cuộc trò chuyện."
            >
              <Link
                href={ROUTES.CUSTOMER.LOGIN_THEN(
                  ROUTES.CUSTOMER.BOOK_DETAIL(props.bookId),
                )}
                className={`${button} bg-accent px-6 text-white hover:bg-accent-hover`}
              >
                Đăng nhập
              </Link>
            </Feedback>
          ) : !isCustomer ? (
            <Feedback
              title="Không gian dành cho độc giả"
              message="Vui lòng sử dụng tài khoản khách hàng để hỏi đáp và lưu lịch sử trao đổi."
            />
          ) : !props.isUnlocked || state.blocked === "forbidden" ? (
            <Feedback
              title="Mở khóa chương để hỏi AI"
              message="Mua sách để trao đổi về nội dung chương này và tiếp tục hành trình lắng nghe."
            >
              <button
                type="button"
                onClick={props.onBuy}
                className={`${button} bg-accent px-6 text-white`}
              >
                Xem thông tin mua sách
              </button>
            </Feedback>
          ) : state.blocked === "unavailable" ? (
            <Feedback
              title="Chương hiện không khả dụng"
              message={
                state.error ? chapterChatErrorMessage(state.error) : undefined
              }
            />
          ) : controller ? (
            <Workspace
              key={controller.instanceId}
              controller={controller}
              state={state}
            />
          ) : (
            <Feedback loading title="Đang mở trợ lý AI…" />
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}

type Session = ReturnType<typeof useChapterChat>;
function Workspace({
  controller,
  state,
}: {
  controller: NonNullable<Session["controller"]>;
  state: Session["state"];
}) {
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const inputId = useId();
  const last = state.messages.at(-1);
  const processing = isChapterChatProcessing(state.messages);
  const busy = state.isSending || Boolean(state.pending);
  const disabled =
    state.isLoading ||
    busy ||
    processing ||
    state.contentChanged ||
    Boolean(state.blocked);
  const localOnly =
    state.pending &&
    !state.messages.some(
      (message) => message.clientMessageId === state.pending?.clientMessageId,
    );

  useEffect(() => {
    if (stick.current && scroller.current)
      scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [
    state.conversation?.id,
    last?.id,
    last?.answer,
    state.pending?.clientMessageId,
    state.isLoading,
    state.isSending,
  ]);

  const submit = async () => {
    if (disabled || !draft.trim()) return;
    const question = draft.trim();
    stick.current = true;
    if (await controller.send(question))
      setDraft((value) => (value.trim() === question ? "" : value));
  };
  const loadOlder = async () => {
    const node = scroller.current;
    const height = node?.scrollHeight ?? 0;
    const top = node?.scrollTop ?? 0;
    await controller.loadOlder();
    requestAnimationFrame(() => {
      if (node && scroller.current === node)
        node.scrollTop = node.scrollHeight - height + top;
    });
  };
  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-5 py-2.5 sm:px-6">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Chọn cuộc trò chuyện</span>
          <select
            value={state.conversation?.id ?? ""}
            disabled={state.isLoading || busy || !state.conversations.length}
            onChange={(event) => {
              stick.current = true;
              void controller.select(event.target.value);
            }}
            className="h-10 w-full appearance-none truncate rounded-xl bg-slate-50 pl-3 pr-8 text-xs text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
          >
            {!state.conversation && (
              <option value="">Cuộc trò chuyện mới</option>
            )}
            {state.conversations.map((conversation, index) => (
              <option key={conversation.id} value={conversation.id}>
                Trao đổi {index + 1} · {dateLabel(conversation.createdAt)}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2.5 top-3.5 text-slate-400"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            stick.current = true;
            void controller.newConversation();
          }}
          disabled={state.isLoading || busy}
          className={`${button} border border-rose-100 text-accent hover:bg-accent-light`}
          title="Bắt đầu cuộc trò chuyện mới"
        >
          <Plus size={15} />
          <span>Mới</span>
        </button>
        <button
          type="button"
          onClick={() => {
            void controller.refresh();
          }}
          disabled={state.isLoading || state.isSending}
          className={`${button} w-10 px-0 text-slate-400 hover:bg-slate-100`}
          aria-label="Tải lại kết quả hỏi đáp"
        >
          <RefreshCw size={16} />
        </button>
        {state.canLoadConversations && (
          <button
            type="button"
            disabled={state.isLoadingConversations || busy}
            onClick={() => {
              void controller.loadConversations();
            }}
            className="w-full text-left text-[11px] font-semibold text-accent hover:underline"
          >
            {state.isLoadingConversations
              ? "Đang tải…"
              : "Xem thêm cuộc trò chuyện"}
          </button>
        )}
      </div>

      {state.contentChanged && (
        <div
          role="status"
          className="shrink-0 border-b border-amber-100 bg-amber-50 px-5 py-3 text-xs leading-5 text-amber-900"
        >
          Nội dung chương đã được cập nhật. Bạn vẫn có thể đọc trao đổi cũ; chọn{" "}
          <strong>Mới</strong> để tiếp tục với nội dung hiện tại.
        </div>
      )}
      {state.error && !state.contentChanged && (
        <div
          role="alert"
          className="shrink-0 border-b border-rose-100 bg-rose-50 px-5 py-3 text-xs leading-5 text-rose-800"
        >
          <p>{chapterChatErrorMessage(state.error)}</p>
          {!state.pending && !state.isSending && (
            <button
              type="button"
              onClick={() => {
                void (state.conversation
                  ? controller.refresh()
                  : controller.start());
              }}
              className="mt-1 font-bold underline"
            >
              Thử tải lại
            </button>
          )}
        </div>
      )}

      <div
        ref={scroller}
        onScroll={(event) => {
          const node = event.currentTarget;
          stick.current =
            node.scrollHeight - node.scrollTop - node.clientHeight < 90;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-gradient-to-b from-slate-50/70 to-white px-5 py-6 sm:px-6"
      >
        {state.isLoading ? (
          <div
            role="status"
            className="flex h-full items-center justify-center gap-2 text-sm text-slate-500"
          >
            <LoaderCircle size={18} className="animate-spin" />
            Đang tải cuộc trò chuyện…
          </div>
        ) : (
          <>
            {state.olderPage !== null && (
              <div className="mb-5 text-center">
                <button
                  type="button"
                  disabled={state.isLoadingOlder || state.isSending}
                  onClick={() => {
                    void loadOlder();
                  }}
                  className={`${button} border border-slate-200 bg-white text-slate-500 hover:border-accent`}
                >
                  {state.isLoadingOlder ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Clock3 size={14} />
                  )}
                  Xem trao đổi trước
                </button>
              </div>
            )}
            {!state.messages.length && !state.pending && (
              <div className="flex min-h-[230px] flex-col justify-center pb-5">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-rose-100/70 text-accent">
                  <MessageCircle size={26} />
                </div>
                <h3 className="text-xl font-bold tracking-tight text-slate-900">
                  Bạn muốn hiểu thêm điều gì?
                </h3>
                <p className="mb-5 mt-2 text-sm leading-6 text-slate-500">
                  Cùng khám phá ý chính, giải thích khái niệm hoặc tìm ví dụ từ
                  chương này.
                </p>
                <div className="space-y-2">
                  {prompts.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      disabled={disabled}
                      onClick={() => {
                        setDraft(prompt);
                        textarea.current?.focus();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3 text-left text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-accent disabled:opacity-40"
                    >
                      <Sparkles size={14} className="shrink-0 text-accent" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div
              role="log"
              aria-label="Nội dung hỏi đáp theo chương"
              aria-live="polite"
              aria-relevant="additions text"
              className="space-y-6"
            >
              {state.messages.map((message) => (
                <div key={message.id} className="space-y-3">
                  <Question text={message.message} />
                  <Answer
                    message={message}
                    pending={
                      state.pending?.clientMessageId === message.clientMessageId
                    }
                    sending={state.isSending}
                    source={state.conversation?.chapterTitle ?? ""}
                    onRetry={() => {
                      void controller.retry(message);
                    }}
                    onRecover={() => {
                      void controller.recover();
                    }}
                  />
                </div>
              ))}
              {localOnly && state.pending && (
                <div className="space-y-3">
                  <Question text={state.pending.message} />
                  <Pending
                    sending={state.isSending}
                    onRecover={() => {
                      void controller.recover();
                    }}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="shrink-0 border-t border-slate-100 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6"
      >
        <label htmlFor={inputId} className="sr-only">
          Câu hỏi về chương đang chọn
        </label>
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-2.5 transition-shadow focus-within:border-rose-300 focus-within:ring-2 focus-within:ring-rose-50">
          <textarea
            id={inputId}
            ref={textarea}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            disabled={disabled}
            maxLength={MAX_CHAPTER_CHAT_QUESTION_LENGTH}
            rows={2}
            placeholder={
              state.contentChanged
                ? "Bắt đầu cuộc trò chuyện mới để hỏi tiếp…"
                : "Hỏi về chương này…"
            }
            className="max-h-32 min-h-12 w-full resize-none bg-transparent px-1 py-1 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void submit();
              }
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="submit"
              disabled={disabled || !draft.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white shadow-sm transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-35"
              aria-label="Gửi câu hỏi về chương"
            >
              {state.isSending ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <ArrowUp size={19} />
              )}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

function Question({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[90%] rounded-2xl rounded-tr-md bg-accent px-4 py-3 text-sm leading-6 text-white shadow-sm">
        <span className="sr-only">Bạn: </span>
        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
          {text}
        </p>
      </div>
    </div>
  );
}
function Answer({
  message,
  pending,
  sending,
  source,
  onRetry,
  onRecover,
}: {
  message: ChapterChatMessage;
  pending: boolean;
  sending: boolean;
  source: string;
  onRetry: () => void;
  onRecover: () => void;
}) {
  if (pending) return <Pending sending={sending} onRecover={onRecover} />;
  if (message.status === "COMPLETED" && message.answer)
    return (
      <div className="flex gap-2.5">
        <span
          className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent"
          aria-hidden="true"
        >
          <Sparkles size={15} />
        </span>
        <article className="min-w-0 flex-1">
          <span className="sr-only">Trợ lý AI: </span>
          <ChapterChatAnswer text={message.answer} />
          <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
            <Check size={12} />
            <span>Nguồn chương: {source}</span>
          </p>
        </article>
      </div>
    );
  const retryable = canRetryChapterChatMessage(message);
  return (
    <div className="ml-9 rounded-xl border border-slate-100 bg-white p-3 text-xs leading-5 text-slate-500">
      <p className="flex items-start gap-2">
        {message.status === "PROCESSING" ? (
          <LoaderCircle
            size={15}
            className="mt-0.5 shrink-0 animate-spin text-accent"
          />
        ) : (
          <MessageCircle size={15} className="mt-0.5 shrink-0 text-rose-500" />
        )}
        <span>
          {message.status === "PROCESSING"
            ? "AI đang đọc chương và chuẩn bị câu trả lời…"
            : chapterChatErrorMessage(message.failure ?? "unknown")}
        </span>
      </p>
      {retryable && (
        <button
          type="button"
          disabled={sending}
          onClick={onRetry}
          className="mt-2 inline-flex items-center gap-1 font-semibold text-accent hover:underline disabled:opacity-40"
        >
          <RefreshCw size={13} />
          Thử lại câu hỏi này
        </button>
      )}
    </div>
  );
}
function Pending({
  sending,
  onRecover,
}: {
  sending: boolean;
  onRecover: () => void;
}) {
  return (
    <div className="ml-9 rounded-xl border border-rose-100 bg-rose-50/50 px-3 py-3 text-xs leading-5 text-slate-600">
      <p className="flex items-center gap-2">
        {sending ? (
          <LoaderCircle size={15} className="animate-spin text-accent" />
        ) : (
          <Clock3 size={15} className="text-accent" />
        )}
        {sending
          ? "Đang gửi câu hỏi và chờ AI trả lời…"
          : "Kết nối bị gián đoạn. Lượt gửi của bạn đang chờ được xác nhận."}
      </p>
      {!sending && (
        <button
          type="button"
          onClick={onRecover}
          className="mt-2 font-bold text-accent hover:underline"
        >
          Kiểm tra kết quả
        </button>
      )}
    </div>
  );
}
function Feedback({
  title,
  message,
  loading,
  children,
}: {
  title: string;
  message?: string;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-8 text-center">
      {loading ? (
        <LoaderCircle size={27} className="animate-spin text-accent" />
      ) : (
        <div className="rounded-3xl bg-accent-light p-5 text-accent">
          <Sparkles size={30} />
        </div>
      )}
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      {message && (
        <p className="max-w-xs text-sm leading-6 text-slate-500">{message}</p>
      )}
      {children}
    </div>
  );
}
