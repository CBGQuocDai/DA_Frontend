export interface ChapterChatScope {
  bookId: number;
  chapterId: number;
}

export interface ChapterChatSource extends ChapterChatScope {
  bookTitle: string;
  chapterTitle: string;
  contentVersion: string;
}

export interface ChapterChatConversation extends ChapterChatSource {
  id: string;
  createdAt: string;
}

export type ChapterChatFailure =
  | "sessionExpired"
  | "forbidden"
  | "unavailable"
  | "conversationMissing"
  | "contentChanged"
  | "contentTooLong"
  | "contentEmpty"
  | "busy"
  | "conflict"
  | "emptyAnswer"
  | "providerUnavailable"
  | "invalidResponse"
  | "connection"
  | "invalidQuestion"
  | "unknown";

/** Lỗi nghiệp vụ; mã HTTP và mã lỗi BE được chuẩn hóa tại adapter. */
export class ChapterChatError extends Error {
  constructor(
    public readonly kind: ChapterChatFailure,
    public readonly canReconcile = false,
  ) {
    super(kind);
    this.name = "ChapterChatError";
  }
}

export interface ChapterChatMessage {
  id: string;
  clientMessageId: string;
  message: string;
  answer?: string;
  status: "PROCESSING" | "COMPLETED" | "FAILED";
  failure?: ChapterChatFailure;
  processingExpiresAt?: string;
}

export const MAX_CHAPTER_CHAT_QUESTION_LENGTH = 2000;

export const isValidChapterChatQuestion = (message: string) =>
  Boolean(message.trim()) && message.length <= MAX_CHAPTER_CHAT_QUESTION_LENGTH;

export const isChapterChatProcessing = (messages: ChapterChatMessage[]) =>
  messages.some((message) => message.status === "PROCESSING");

export const canRetryChapterChatMessage = (
  message: ChapterChatMessage,
  now = Date.now(),
) =>
  message.status === "FAILED" ||
  (message.status === "PROCESSING" &&
    message.processingExpiresAt !== undefined &&
    Date.parse(message.processingExpiresAt) <= now);
