"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { chapterChat } from "@/src/composition/chapterChat";
import { isChapterChatProcessing } from "@/src/domain/customer/chapterChat";
import { EMPTY_CHAPTER_CHAT_STATE as empty } from "@/src/application/customer/createChapterChat";
import { useCustomerAuth } from "./useCustomerAuth";

const emptySubscribe = () => () => {};

export function useChapterChat(
  bookId: number,
  chapterId: number,
  enabled: boolean,
) {
  const auth = useCustomerAuth();
  const token = useSyncExternalStore(
    chapterChat.subscribeSession,
    chapterChat.getSessionSnapshot,
    () => null,
  );
  const customerId = auth.user?.role === "CUSTOMER" ? auth.user.id : null;
  const controller = useMemo(() => {
    if (!enabled || !token || !customerId) return null;
    return chapterChat.create({ bookId, chapterId }, token);
  }, [bookId, chapterId, customerId, enabled, token]);
  const state = useSyncExternalStore(
    controller?.subscribe ?? emptySubscribe,
    controller?.getSnapshot ?? (() => empty),
    () => empty,
  );

  useEffect(() => {
    if (!controller) return;
    void controller.start();
    return () => controller.stop();
  }, [controller]);

  const processing = isChapterChatProcessing(state.messages);
  useEffect(() => {
    if (!controller || !processing || state.isSending || state.blocked) return;
    let stopped = false;
    let polling = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (stopped || polling) return;
      polling = true;
      try {
        if (document.visibilityState === "visible") await controller.refresh();
      } finally {
        polling = false;
        if (!stopped)
          timer = setTimeout(
            poll,
            controller.getSnapshot().error ? 8000 : 3000,
          );
      }
    };
    const visible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        void poll();
      }
    };
    timer = setTimeout(poll, 3000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [controller, processing, state.isSending, state.blocked]);

  return { auth, state, controller };
}
