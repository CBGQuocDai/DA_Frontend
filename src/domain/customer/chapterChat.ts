export interface ChapterChatScope {
  bookId: number;
  chapterId: number;
}

export interface ChapterChatConversation extends ChapterChatScope {
  id: number;
  createdAt: string;
}

export type ChapterChatFailure =
  | "sessionExpired"
  | "forbidden"
  | "unavailable"
  | "conversationMissing"
  | "contentInvalid"
  | "contentTooLong"
  | "contentEmpty"
  | "emptyAnswer"
  | "providerUnavailable"
  | "invalidResponse"
  | "connection"
  | "invalidQuestion"
  | "unknown";

/** Lỗi nghiệp vụ; mã HTTP và mã lỗi BE được chuẩn hóa tại adapter. */
export class ChapterChatError extends Error {
  constructor(public readonly kind: ChapterChatFailure) {
    super(kind);
    this.name = "ChapterChatError";
  }
}

export interface ChapterChatMessage {
  id: number;
  message: string;
  answer: string;
  createdAt: string;
}

export const MAX_CHAPTER_CHAT_QUESTION_LENGTH = 2000;

export const isValidChapterChatQuestion = (message: string) =>
  Boolean(message.trim()) && message.length <= MAX_CHAPTER_CHAT_QUESTION_LENGTH;
