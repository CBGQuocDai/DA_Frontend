import {
  API_BASE_URL,
  API_ENDPOINTS,
} from "@/src/shared/constants/api.constants";
import type { PaginatedResponse } from "@/src/shared/types/common.types";
import type {
  ChapterChatRepository,
  ChapterChatPage,
} from "@/src/application/customer/chapterChat.ports";
import {
  ChapterChatError,
  isValidChapterChatQuestion,
  type ChapterChatConversation,
  type ChapterChatFailure,
  type ChapterChatMessage,
  type ChapterChatScope,
  type ChapterChatSource,
} from "@/src/domain/customer/chapterChat";

interface ConversationDto extends ChapterChatConversation {
  updatedAt: string;
}
interface MessageDto extends Omit<ChapterChatMessage, "failure"> {
  createdAt: string;
  errorCode?: number;
}
interface HistoryDto {
  conversation: ConversationDto;
  contentChanged: boolean;
  messages: PaginatedResponse<MessageDto>;
}
interface ExchangeDto {
  conversationId: string;
  source: ChapterChatSource;
  message: MessageDto;
}

function failureKind(status?: number, code?: number): ChapterChatFailure {
  if (status === 401) return "sessionExpired";
  if (status === 403) return "forbidden";
  if (code === 4006 || code === 4013) return "unavailable";
  if (code === 4400 || status === 404) return "conversationMissing";
  if (code === 4401) return "contentChanged";
  if (code === 4402 || status === 413) return "contentTooLong";
  if (code === 4403 || status === 422) return "contentEmpty";
  if (code === 4404) return "busy";
  if (code === 4405) return "conflict";
  if (code === 5021) return "emptyAnswer";
  if (code === 5031 || status === 503 || status === 429)
    return "providerUnavailable";
  return "unknown";
}

const toSource = (value: ChapterChatSource): ChapterChatSource => ({
  bookId: value.bookId,
  chapterId: value.chapterId,
  bookTitle: value.bookTitle,
  chapterTitle: value.chapterTitle,
  contentVersion: value.contentVersion,
});
const toConversation = (value: ConversationDto): ChapterChatConversation => ({
  ...toSource(value),
  id: value.id,
  createdAt: value.createdAt,
});
const toMessage = (value: MessageDto): ChapterChatMessage => ({
  id: value.id,
  clientMessageId: value.clientMessageId,
  message: value.message,
  status: value.status,
  ...(value.status === "COMPLETED" ? { answer: value.answer } : {}),
  ...(value.status === "PROCESSING"
    ? { processingExpiresAt: value.processingExpiresAt }
    : {}),
  ...(value.status === "FAILED"
    ? { failure: failureKind(undefined, value.errorCode) }
    : {}),
});
const toPage = <T, R>(
  value: PaginatedResponse<T>,
  map: (item: T) => R,
): ChapterChatPage<R> => ({
  content: value.content.map(map),
  page: value.page,
  totalPage: value.totalPage,
});

const uuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value);
const date = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value));
const validSource = (value: ChapterChatSource, scope: ChapterChatScope) =>
  value?.bookId === scope.bookId &&
  value.chapterId === scope.chapterId &&
  typeof value.bookTitle === "string" &&
  typeof value.chapterTitle === "string" &&
  /^[a-f\d]{64}$/i.test(value.contentVersion);
const validConversation = (value: ConversationDto, scope: ChapterChatScope) =>
  validSource(value, scope) &&
  uuid(value.id) &&
  date(value.createdAt) &&
  date(value.updatedAt);
const validMessage = (value: MessageDto) =>
  value &&
  uuid(value.id) &&
  uuid(value.clientMessageId) &&
  typeof value.message === "string" &&
  ["PROCESSING", "COMPLETED", "FAILED"].includes(value.status) &&
  date(value.createdAt) &&
  (value.status !== "COMPLETED" ||
    (typeof value.answer === "string" && Boolean(value.answer.trim()))) &&
  (value.status !== "PROCESSING" || date(value.processingExpiresAt)) &&
  (value.status !== "FAILED" || Number.isInteger(value.errorCode));
function validPage<T>(
  value: PaginatedResponse<T>,
  page: number,
  size: number,
  valid: (item: T) => boolean,
) {
  return (
    value &&
    Array.isArray(value.content) &&
    value.content.length <= size &&
    value.content.every(valid) &&
    value.page === page &&
    value.pageSize === size &&
    Number.isInteger(value.total) &&
    value.total >= value.content.length &&
    Number.isInteger(value.totalPage) &&
    value.totalPage === Math.ceil(value.total / size)
  );
}
const invalid = () => new ChapterChatError("invalidResponse", true);

/** Captured Bearer token; no Gemini key, source text, customerId or client history is sent. */
export function createChapterChatRepository(
  scope: ChapterChatScope,
  token: string,
  onExpired: () => void,
): ChapterChatRepository {
  if (
    !Number.isSafeInteger(scope.bookId) ||
    scope.bookId < 1 ||
    !Number.isSafeInteger(scope.chapterId) ||
    scope.chapterId < 1 ||
    !token
  )
    throw invalid();
  const listSize = 10;
  const messageSize = 20;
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
      if (response.status === 401) onExpired();
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.code !== 2000)
        throw new ChapterChatError(
          failureKind(
            response.status,
            typeof result?.code === "number" ? result.code : undefined,
          ),
          response.status >= 500 || response.status === 429,
        );
      return result.data as T;
    } catch (error) {
      if (error instanceof ChapterChatError) throw error;
      throw new ChapterChatError("connection", true);
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
    }
  };
  return {
    async conversations(page, signal) {
      const value = await request<PaginatedResponse<ConversationDto>>(
        `${API_ENDPOINTS.CHAPTER_CHAT.CONVERSATIONS(scope.bookId, scope.chapterId)}?page=${page}&size=${listSize}`,
        signal,
      );
      if (
        !validPage(value, page, listSize, (item) =>
          validConversation(item, scope),
        )
      )
        throw invalid();
      return toPage(value, toConversation);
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
    async history(id, page, signal) {
      if (!uuid(id)) throw invalid();
      const value = await request<HistoryDto>(
        `${API_ENDPOINTS.CHAPTER_CHAT.MESSAGES(id)}?page=${page}&size=${messageSize}`,
        signal,
      );
      if (
        !value ||
        value.conversation?.id !== id ||
        !validConversation(value.conversation, scope) ||
        typeof value.contentChanged !== "boolean" ||
        !validPage(value.messages, page, messageSize, validMessage)
      )
        throw invalid();
      return {
        conversation: toConversation(value.conversation),
        contentChanged: value.contentChanged,
        messages: toPage(value.messages, toMessage),
      };
    },
    async send(id, body, signal) {
      if (
        !uuid(id) ||
        !uuid(body.clientMessageId) ||
        !isValidChapterChatQuestion(body.message)
      )
        throw invalid();
      const value = await request<ExchangeDto>(
        API_ENDPOINTS.CHAPTER_CHAT.MESSAGES(id),
        signal,
        body,
      );
      if (
        !value ||
        value.conversationId !== id ||
        !validSource(value.source, scope) ||
        !validMessage(value.message) ||
        value.message.clientMessageId !== body.clientMessageId ||
        value.message.message !== body.message.trim()
      )
        throw invalid();
      return {
        source: toSource(value.source),
        message: toMessage(value.message),
      };
    },
  };
}
