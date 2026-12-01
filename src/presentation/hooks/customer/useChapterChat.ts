"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { chapterChat } from "@/src/composition/chapterChat";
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

  return { auth, state, controller };
}
