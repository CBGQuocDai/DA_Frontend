import {
  API_BASE_URL,
  API_ENDPOINTS,
} from "@/src/shared/constants/api.constants";
import type { ChapterChatRepository } from "@/src/application/customer/chapterChat.ports";
import {
  ChapterChatError,
  isValidChapterChatQuestion,
  type ChapterChatConversation,
  type ChapterChatFailure,
  type ChapterChatMessage,
  type ChapterChatScope,
} from "@/src/domain/customer/chapterChat";

interface ConversationDto extends ChapterChatConversation {
  updatedAt: string;
}

type MessageDto = ChapterChatMessage;

function failureKind(status?: number, code?: number): ChapterChatFailure {
  if (status === 401 || code === 4001) return "sessionExpired";
  if (status === 403) return "forbidden";
  if (code === 4006 || code === 4013) return "unavailable";
  if (code === 4016) return "contentInvalid";
  if (code === 4099) return "invalidQuestion";
  if (code === 4400 || status === 404) return "conversationMissing";
  if (code === 4402 || status === 413) return "contentTooLong";
  if (code === 4403 || status === 422) return "contentEmpty";
  if (code === 5021) return "emptyAnswer";
  if (code === 5031 || status === 503 || status === 429) {
    return "providerUnavailable";
  }
  return "unknown";
}

const toConversation = (value: ConversationDto): ChapterChatConversation => ({
  id: value.id,
  bookId: value.bookId,
  chapterId: value.chapterId,
  createdAt: value.createdAt,
});

const toMessage = (value: MessageDto): ChapterChatMessage => ({
  id: value.id,
  message: value.message,
  answer: value.answer,
  createdAt: value.createdAt,
});

const positiveInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

const date = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value));

const validConversation = (value: ConversationDto, scope: ChapterChatScope) =>
  Boolean(value) &&
  value.bookId === scope.bookId &&
  value.chapterId === scope.chapterId &&
  positiveInt(value.id) &&
  date(value.createdAt) &&
  date(value.updatedAt);

const validMessage = (value: MessageDto) =>
  Boolean(value) &&
  positiveInt(value.id) &&
  typeof value.message === "string" &&
  typeof value.answer === "string" &&
  Boolean(value.answer.trim()) &&
  date(value.createdAt);

const invalid = () => new ChapterChatError("invalidResponse");

/** Captured Bearer token; không gửi Gemini key, văn bản chương hoặc lịch sử thô từ client. */
export function createChapterChatRepository(
  scope: ChapterChatScope,
  token: string,
  onExpired: () => void,
): ChapterChatRepository {
  if (!positiveInt(scope.bookId) || !positiveInt(scope.chapterId) || !token) {
    throw invalid();
  }

  const request = async <T>(
    path: string,
    signal: AbortSignal,
    body?: unknown,
  ): Promise<T> => {
    const abort = new AbortController();
    const cancel = () => abort.abort();
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) abort.abort();
    const timeout = setTimeout(cancel, body === undefined ? 12_000 : 95_000);
    try {
      const response = await fetch(
        `${API_BASE_URL.replace(/\/$/, "")}${path}`,
        {
          method: body === undefined ? "GET" : "POST",
          signal: abort.signal,
          cache: "no-store",
          credentials: "omit",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            ...(body === undefined
              ? {}
              : { "Content-Type": "application/json" }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        },
      );
      const result = await response.json().catch(() => null);
      if (response.status === 401 || result?.code === 4001) onExpired();
      if (!response.ok || result?.code !== 2000) {
        throw new ChapterChatError(
          failureKind(
            response.status,
            typeof result?.code === "number" ? result.code : undefined,
          ),
        );
      }
      return result.data as T;
    } catch (error) {
      if (error instanceof ChapterChatError) throw error;
      throw new ChapterChatError("connection");
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
    }
  };

  return {
    async conversations(signal) {
      const value = await request<ConversationDto[]>(
        API_ENDPOINTS.CHAPTER_CHAT.CONVERSATIONS(scope.bookId, scope.chapterId),
        signal,
      );
      if (
        !Array.isArray(value) ||
        !value.every((item) => validConversation(item, scope))
      ) {
        throw invalid();
      }
      return value.map(toConversation);
    },

    async create(signal) {
      const value = await request<ConversationDto>(
        API_ENDPOINTS.CHAPTER_CHAT.CONVERSATIONS(scope.bookId, scope.chapterId),
        signal,
        {},
      );
      if (!validConversation(value, scope)) throw invalid();
      return toConversation(value);
    },

    async messages(id, signal) {
      if (!positiveInt(id)) throw invalid();
      const value = await request<MessageDto[]>(
        API_ENDPOINTS.CHAPTER_CHAT.MESSAGES(id),
        signal,
      );
      if (!Array.isArray(value) || !value.every(validMessage)) {
        throw invalid();
      }
      return value.map(toMessage);
    },

    async send(id, body, signal) {
      if (!positiveInt(id) || !isValidChapterChatQuestion(body.message)) {
        throw invalid();
      }
      const value = await request<MessageDto>(
        API_ENDPOINTS.CHAPTER_CHAT.MESSAGES(id),
        signal,
        body,
      );
      if (!validMessage(value) || value.message !== body.message.trim()) {
        throw invalid();
      }
      return toMessage(value);
    },
  };
}
