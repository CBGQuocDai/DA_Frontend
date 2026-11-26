import { createChapterChat } from "@/src/application/customer/createChapterChat";
import type { ChapterChatScope } from "@/src/domain/customer/chapterChat";
import { createChapterChatRepository } from "@/src/infrastructure/repositories/chapterChatRepository";
import { createCustomerSessionStorage } from "@/src/infrastructure/storage/customerSessionStorage";

const storage = createCustomerSessionStorage();
let nextInstance = 0;

/** Nối use case với HTTP, phiên đăng nhập và bộ sinh ID ở một nơi. */
export const chapterChat = {
  getSessionSnapshot: storage.getToken,
  subscribeSession: (listener: () => void) =>
    storage.subscribe(listener, () => {}),
  create: (scope: ChapterChatScope, token: string) => ({
    instanceId: ++nextInstance,
    ...createChapterChat(
      createChapterChatRepository(scope, token, () => {
        if (storage.getToken() === token) storage.clear();
      }),
      () => crypto.randomUUID(),
    ),
  }),
};
