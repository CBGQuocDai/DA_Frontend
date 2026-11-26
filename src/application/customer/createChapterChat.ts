import {
  ChapterChatError,
  canRetryChapterChatMessage,
  isChapterChatProcessing,
  isValidChapterChatQuestion,
  type ChapterChatConversation,
  type ChapterChatMessage,
  type ChapterChatFailure,
} from "@/src/domain/customer/chapterChat";
import type {
  ChapterChatRepository,
  ChapterChatHistory,
  ChapterChatRequest,
} from "./chapterChat.ports";

export interface ChapterChatState {
  conversations: ChapterChatConversation[];
  conversation: ChapterChatConversation | null;
  messages: ChapterChatMessage[];
  pending: ChapterChatRequest | null;
  isLoading: boolean;
  isSending: boolean;
  isLoadingOlder: boolean;
  isLoadingConversations: boolean;
  canLoadConversations: boolean;
  olderPage: number | null;
  contentChanged: boolean;
  blocked: "login" | "forbidden" | "unavailable" | null;
  error: ChapterChatFailure | null;
}

export const EMPTY_CHAPTER_CHAT_STATE: ChapterChatState = {
  conversations: [],
  conversation: null,
  messages: [],
  pending: null,
  isLoading: false,
  isSending: false,
  isLoadingOlder: false,
  isLoadingConversations: false,
  canLoadConversations: false,
  olderPage: null,
  contentChanged: false,
  blocked: null,
  error: null,
};
const merge = (messages: ChapterChatMessage[]) =>
  Array.from(
    new Map(messages.map((message) => [message.id, message])).values(),
  );
const asError = (error: unknown) =>
  error instanceof ChapterChatError
    ? error
    : new ChapterChatError("unknown", true);

/** Use case nhận repository và bộ sinh ID; không phụ thuộc React, HTTP hoặc storage. */
export function createChapterChat(
  repository: ChapterChatRepository,
  makeId: () => string,
) {
  let state = EMPTY_CHAPTER_CHAT_STATE;
  let active = false;
  let revision = 0;
  let abort = new AbortController();
  let conversationPage = 0;
  let latestPage = 0;
  let writes = 0;
  let refreshJob: Promise<void> | null = null;
  const pages = new Map<string, number>();
  const listeners = new Set<() => void>();
  const publish = (patch: Partial<ChapterChatState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };
  const current = (version: number) =>
    active && version === revision && !abort.signal.aborted;
  const advance = () => {
    revision += 1;
    abort.abort();
    abort = new AbortController();
    refreshJob = null;
    pages.clear();
    latestPage = 0;
    return revision;
  };
  const remember = (history: ChapterChatHistory) =>
    history.messages.content.forEach((message) =>
      pages.set(message.clientMessageId, history.messages.page),
    );
  const fail = (error: unknown) => {
    const { kind } = asError(error);
    const blocked =
      kind === "sessionExpired"
        ? "login"
        : kind === "forbidden"
          ? "forbidden"
          : kind === "unavailable"
            ? "unavailable"
            : null;
    publish({
      error: kind,
      ...(blocked ? { blocked, messages: [], pending: null } : {}),
      ...(kind === "contentChanged"
        ? { contentChanged: true, pending: null }
        : {}),
    });
  };
  const applyHistory = (history: ChapterChatHistory) => {
    remember(history);
    const messages = merge([...state.messages, ...history.messages.content]);
    publish({
      conversation: history.conversation,
      messages,
      contentChanged: state.contentChanged || history.contentChanged,
      ...(state.pending &&
      messages.some(
        (message) => message.clientMessageId === state.pending?.clientMessageId,
      )
        ? { pending: null }
        : {}),
    });
  };
  const loadWindow = async (
    conversation: ChapterChatConversation,
    version: number,
  ) => {
    const first = await repository.history(conversation.id, 0, abort.signal);
    if (!current(version)) return;
    latestPage = Math.max(0, first.messages.totalPage - 1);
    const last = latestPage
      ? await repository.history(conversation.id, latestPage, abort.signal)
      : first;
    if (!current(version)) return;
    remember(last);
    publish({
      conversation: last.conversation,
      messages: last.messages.content,
      contentChanged: last.contentChanged,
      olderPage: latestPage > 0 ? latestPage - 1 : null,
    });
  };
  const initialize = async () => {
    if (!active) return;
    const version = advance();
    conversationPage = 0;
    publish({ ...EMPTY_CHAPTER_CHAT_STATE, isLoading: true });
    try {
      const list = await repository.conversations(0, abort.signal);
      if (!current(version)) return;
      publish({
        conversations: list.content,
        canLoadConversations: list.totalPage > 1,
      });
      if (list.content[0]) await loadWindow(list.content[0], version);
    } catch (error) {
      if (current(version)) fail(error);
    } finally {
      if (current(version)) publish({ isLoading: false });
    }
  };
  const refresh = (): Promise<void> => {
    if (!active || state.isLoading || state.isSending || state.blocked)
      return Promise.resolve();
    if (!state.conversation) return initialize();
    if (refreshJob) return refreshJob;
    const version = revision;
    const id = state.conversation.id;
    const requested = new Set([latestPage]);
    state.messages
      .filter((message) => message.status === "PROCESSING")
      .forEach((message) =>
        requested.add(pages.get(message.clientMessageId) ?? latestPage),
      );
    const job = (async () => {
      try {
        const results = await Promise.all(
          [...requested].map((page) =>
            repository.history(id, page, abort.signal),
          ),
        );
        if (!current(version)) return;
        results.forEach(applyHistory);
        const last = Math.max(
          0,
          ...results.map((result) => result.messages.totalPage - 1),
        );
        if (last > latestPage) {
          const newest = await repository.history(id, last, abort.signal);
          if (!current(version)) return;
          applyHistory(newest);
          latestPage = last;
        }
        publish({ error: null });
      } catch (error) {
        if (current(version)) fail(error);
      } finally {
        if (current(version)) refreshJob = null;
      }
    })();
    refreshJob = job;
    return job;
  };
  const write = async (request: ChapterChatRequest): Promise<boolean> => {
    if (
      !active ||
      state.isSending ||
      state.isLoading ||
      state.blocked ||
      state.contentChanged
    )
      return false;
    if (!isValidChapterChatQuestion(request.message)) {
      publish({ error: "invalidQuestion" });
      return false;
    }
    const version = revision;
    writes += 1;
    publish({ isSending: true, error: null });
    let conversation = state.conversation;
    let refreshAfterWrite = false;
    try {
      if (!conversation) {
        conversation = await repository.create(abort.signal);
        if (!current(version)) return false;
        publish({
          conversation,
          conversations: [conversation, ...state.conversations],
        });
      }
      // A GET begun before the write must not overwrite a newly recovered/finished turn.
      await refreshJob;
      if (!current(version)) return false;
      if (state.blocked || state.contentChanged) return false;
      publish({ pending: { ...request, retry: false } });
      let result;
      try {
        result = await repository.send(conversation.id, request, abort.signal);
      } catch (error) {
        if (!current(version)) return false;
        // Reconcile an uncertain write once using the SAME id, never re-run a FAILED turn.
        if (!asError(error).canReconcile) throw error;
        result = await repository.send(
          conversation.id,
          { ...request, retry: false },
          abort.signal,
        );
      }
      if (!current(version)) return false;
      if (result.source.contentVersion !== conversation.contentVersion)
        throw new ChapterChatError("invalidResponse", true);
      publish({
        messages: merge([...state.messages, result.message]),
        pending: null,
        error: null,
      });
      return true;
    } catch (error) {
      if (!current(version)) return false;
      fail(error);
      const { canReconcile, kind } = asError(error);
      if (!canReconcile) {
        publish({ pending: null });
        if (kind === "busy") refreshAfterWrite = true;
        return false;
      }
      // If no conversation was created, the question stays in the composer for a manual send.
      return state.pending !== null;
    } finally {
      if (current(version)) {
        publish({ isSending: false });
        if (refreshAfterWrite) void refresh();
      }
    }
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    start: () => {
      active = true;
      return initialize();
    },
    stop: () => {
      active = false;
      advance();
    },
    refresh,
    select: async (id: string) => {
      if (!active || state.isSending || state.pending) return;
      const conversation = state.conversations.find((item) => item.id === id);
      if (!conversation || id === state.conversation?.id) return;
      const version = advance();
      publish({
        conversation,
        messages: [],
        pending: null,
        olderPage: null,
        contentChanged: false,
        isLoading: true,
        isLoadingOlder: false,
        isLoadingConversations: false,
        error: null,
        blocked: null,
      });
      try {
        await loadWindow(conversation, version);
      } catch (error) {
        if (current(version)) fail(error);
      } finally {
        if (current(version)) publish({ isLoading: false });
      }
    },
    newConversation: async () => {
      if (
        !active ||
        state.isSending ||
        state.pending ||
        state.isLoading ||
        state.blocked
      )
        return;
      const version = revision;
      publish({ isLoading: true, error: null });
      try {
        const conversation = await repository.create(abort.signal);
        if (!current(version)) return;
        advance();
        publish({
          conversation,
          conversations: [conversation, ...state.conversations],
          messages: [],
          pending: null,
          olderPage: null,
          contentChanged: false,
          isLoading: false,
          isLoadingOlder: false,
          isLoadingConversations: false,
        });
      } catch (error) {
        if (current(version)) fail(error);
      } finally {
        if (current(version)) publish({ isLoading: false });
      }
    },
    loadOlder: async () => {
      if (
        !active ||
        !state.conversation ||
        state.olderPage === null ||
        state.isLoadingOlder ||
        state.isLoading ||
        state.isSending
      )
        return;
      const version = revision;
      const writeVersion = writes;
      const page = state.olderPage;
      publish({ isLoadingOlder: true });
      try {
        const history = await repository.history(
          state.conversation.id,
          page,
          abort.signal,
        );
        if (!current(version) || writeVersion !== writes) return;
        remember(history);
        publish({
          messages: merge([...history.messages.content, ...state.messages]),
          olderPage: page > 0 ? page - 1 : null,
          contentChanged: state.contentChanged || history.contentChanged,
          error: null,
        });
      } catch (error) {
        if (current(version)) fail(error);
      } finally {
        if (current(version)) publish({ isLoadingOlder: false });
      }
    },
    loadConversations: async () => {
      if (
        !active ||
        !state.canLoadConversations ||
        state.isLoadingConversations
      )
        return;
      const version = revision;
      publish({ isLoadingConversations: true });
      try {
        const page = await repository.conversations(
          conversationPage + 1,
          abort.signal,
        );
        if (!current(version)) return;
        conversationPage = page.page;
        publish({
          conversations: Array.from(
            new Map(
              [...state.conversations, ...page.content].map((item) => [
                item.id,
                item,
              ]),
            ).values(),
          ),
          canLoadConversations: page.page + 1 < page.totalPage,
        });
      } catch (error) {
        if (current(version)) fail(error);
      } finally {
        if (current(version)) publish({ isLoadingConversations: false });
      }
    },
    send: (message: string) =>
      state.pending || isChapterChatProcessing(state.messages)
        ? Promise.resolve(false)
        : write({
            clientMessageId: makeId(),
            message: message.trim(),
            retry: false,
          }),
    recover: () =>
      state.pending
        ? write({ ...state.pending, retry: false })
        : refresh().then(() => true),
    retry: (message: ChapterChatMessage) => {
      const saved = state.messages.find((item) => item.id === message.id);
      return !saved || state.pending || !canRetryChapterChatMessage(saved)
        ? Promise.resolve(false)
        : write({
            clientMessageId: saved.clientMessageId,
            message: saved.message,
            retry: true,
          });
    },
  };
}
