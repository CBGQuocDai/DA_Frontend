"use client";

import { useCallback, useSyncExternalStore } from "react";
import { customerAccount } from "@/src/composition/customerAccount";
import { customerService } from "@/src/infrastructure/api/services/customer.service";
import { authStorage } from "@/src/infrastructure/storage/authStorage";
import type { ProfileBookItem } from "@/src/presentation/components/customer/profile/profile.types";
import type { Book } from "@/src/shared/types";
import { isBookPublished } from "@/src/shared/utils/book.utils";
import { getApiErrorMessage } from "@/src/shared/utils/error.utils";
import { resolveMediaUrl } from "@/src/shared/utils/media.utils";
import { useAsyncData } from "../common/useAsyncData";

export interface PurchasedBooksState {
  items: ProfileBookItem[];
  hasLoaded: boolean;
  isLoading: boolean;
  error: string | null;
}

const toItem = (book: Book): ProfileBookItem => ({
  id: book.id,
  title: book.title,
  coverImage: resolveMediaUrl(book.coverImage?.url),
  available: isBookPublished(book),
});

export function usePurchasedBooks(
  customerId: string | undefined,
): PurchasedBooksState & { reload: () => void } {
  const token = useSyncExternalStore(
    customerAccount.subscribe,
    authStorage.getToken,
    () => null,
  );
  const load = useCallback(
    () =>
      customerId && token
        ? customerService.getPurchasedBooks({
            headers: { Authorization: `Bearer ${token}` },
          })
        : Promise.resolve([]),
    [customerId, token],
  );
  const { data, error, isLoading, reload } = useAsyncData(load);

  return {
    items: (data ?? []).map(toItem),
    hasLoaded: Boolean(customerId && token && data !== undefined),
    isLoading,
    error: !customerId
      ? "Vui lòng sử dụng tài khoản khách hàng để xem sách đã mua."
      : error
        ? getApiErrorMessage(
            error,
            "Không thể tải danh sách sách đã mua. Vui lòng thử lại.",
          )
        : null,
    reload,
  };
}
