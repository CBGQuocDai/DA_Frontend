import type {
  ChapterChatConversation,
  ChapterChatMessage,
} from "@/src/domain/customer/chapterChat";

export interface ChapterChatRequest {
  message: string;
}

/** Application nhận port, không biết fetch, Bearer token hoặc localStorage. */
export interface ChapterChatRepository {
  conversations(signal: AbortSignal): Promise<ChapterChatConversation[]>;
  create(signal: AbortSignal): Promise<ChapterChatConversation>;
  messages(id: number, signal: AbortSignal): Promise<ChapterChatMessage[]>;
  send(
    id: number,
    request: ChapterChatRequest,
    signal: AbortSignal,
  ): Promise<ChapterChatMessage>;
}
