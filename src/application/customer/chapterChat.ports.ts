import type {
  ChapterChatConversation,
  ChapterChatMessage,
  ChapterChatSource,
} from "@/src/domain/customer/chapterChat";

export interface ChapterChatPage<T> {
  content: T[];
  page: number;
  totalPage: number;
}
export interface ChapterChatRequest {
  clientMessageId: string;
  message: string;
  retry: boolean;
}
export interface ChapterChatHistory {
  conversation: ChapterChatConversation;
  contentChanged: boolean;
  messages: ChapterChatPage<ChapterChatMessage>;
}
export interface ChapterChatExchange {
  source: ChapterChatSource;
  message: ChapterChatMessage;
}

/** Application nhận port, không biết fetch, Bearer token hoặc localStorage. */
export interface ChapterChatRepository {
  conversations(
    page: number,
    signal: AbortSignal,
  ): Promise<ChapterChatPage<ChapterChatConversation>>;
  create(signal: AbortSignal): Promise<ChapterChatConversation>;
  history(
    id: string,
    page: number,
    signal: AbortSignal,
  ): Promise<ChapterChatHistory>;
  send(
    id: string,
    request: ChapterChatRequest,
    signal: AbortSignal,
  ): Promise<ChapterChatExchange>;
}
