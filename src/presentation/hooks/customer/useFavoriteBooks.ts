"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { customerAccount } from "@/src/composition/customerAccount";
import { bookFavoriteService } from "@/src/infrastructure/api/services/bookFavorite.service";
import { authStorage } from "@/src/infrastructure/storage/authStorage";
import { toast } from "@/src/presentation/components/common/Toast";
import type { FavoriteBookItem } from "@/src/presentation/components/customer/profile/profile.types";
import type { Book } from "@/src/shared/types";
import {
  getApiErrorMessage,
  getApiErrorStatus,
  getApiErrorCode,
} from "@/src/shared/utils/error.utils";
import { resolveMediaUrl } from "@/src/shared/utils/media.utils";
import { useAsyncData } from "../common/useAsyncData";

export interface FavoriteBooksState {
  items: FavoriteBookItem[];
  hasLoaded: boolean;
  isLoading: boolean;
  removingId: number | null;
  error: string | null;
}

interface Mutation {
  load: () => Promise<Book[]>;
  source: Book[];
  removedIds: number[];
  removingId: number | null;
  error: string | null;
}

const toItem = (book: Book): FavoriteBookItem => ({
  id: book.id,
  title: book.title,
  coverImage: resolveMediaUrl(book.coverImage?.url),
  available: book.status === "PUBLISHED",
});

export function useFavoriteBooks(
  customerId: string | undefined,
): FavoriteBooksState & {
  reload: () => void;
  remove: (id: number) => Promise<void>;
} {
  const token = useSyncExternalStore(
    customerAccount.subscribe,
    authStorage.getToken,
    () => null,
  );
  const load = useCallback(
    () =>
      customerId && token
        ? bookFavoriteService.list({
            headers: { Authorization: `Bearer ${token}` },
          })
        : Promise.resolve([]),
    [customerId, token],
  );
  const {
    data,
    error: loadError,
    isLoading,
    reload: reloadData,
  } = useAsyncData(load);
  const [mutation, setMutation] = useState<Mutation | null>(null);
  const generation = useRef(0);
  const pending = useRef<AbortController | null>(null);
  const current = mutation?.load === load ? mutation : null;

  useEffect(() => {
    generation.current += 1;
    pending.current = null;
    return () => {
      generation.current += 1;
      pending.current?.abort();
    };
  }, [load]);

  const reload = () => {
    if (pending.current) return;
    setMutation(null);
    reloadData();
  };

  const remove = async (id: number) => {
    if (
      !customerId ||
      !token ||
      !data?.some((book) => book.id === id) ||
      isLoading ||
      pending.current
    )
      return;
    const version = generation.current;
    const request = new AbortController();
    const config = {
      signal: request.signal,
      headers: { Authorization: `Bearer ${token}` },
    };
    const isCurrent = () =>
      generation.current === version && authStorage.getToken() === token;
    const next = {
      load,
      source: data,
      removedIds: [] as number[],
      removingId: id,
      error: null,
    };
    const update = (patch: Partial<Mutation>) =>
      setMutation((previous) => ({
        ...next,
        removedIds:
          previous?.load === load && previous.source === data
            ? previous.removedIds
            : [],
        ...patch,
      }));
    pending.current = request;
    update({});
    const discard = () => {
      setMutation((previous) => ({
        ...next,
        removingId: null,
        removedIds: [
          ...(previous?.load === load && previous.source === data
            ? previous.removedIds
            : []),
          id,
        ],
      }));
      toast.success("Đã bỏ sách khỏi danh sách yêu thích.");
    };
    let posted = false;
    try {
      const exists = await bookFavoriteService.check(id, config);
      if (!isCurrent()) return;
      if (exists !== false) {
        if (exists !== true) throw new Error("Invalid favorite state");
        posted = true;
        const saved = await bookFavoriteService.toggle(id, config);
        if (!isCurrent()) return;
        if (saved !== false) {
          if (saved !== true) throw new Error("Invalid favorite state");
          update({
            removingId: null,
            error:
              "Trạng thái sách vừa thay đổi. Hãy tải lại danh sách trước khi bỏ yêu thích.",
          });
          return;
        }
      }
      discard();
    } catch (error) {
      if (!isCurrent()) return;
      const unauthorized =
        getApiErrorStatus(error) === 401 || getApiErrorCode(error) === 4010;
      if (posted && !unauthorized && getApiErrorStatus(error) !== 403) {
        try {
          const saved = await bookFavoriteService.check(id, config);
          if (!isCurrent()) return;
          if (saved === false) {
            discard();
            return;
          }
        } catch {
          if (!isCurrent()) return;
        }
      }
      update({
        removingId: null,
        error: getApiErrorMessage(
          error,
          "Không thể bỏ yêu thích. Vui lòng tải lại hoặc thử sau.",
        ),
      });
    } finally {
      if (pending.current === request) pending.current = null;
      if (generation.current === version)
        setMutation((previous) =>
          previous?.load === load
            ? { ...previous, removingId: null }
            : previous,
        );
    }
  };

  return {
    items: (data ?? [])
      .filter(
        (book) =>
          !current ||
          current.source !== data ||
          !current.removedIds.includes(book.id),
      )
      .map(toItem),
    hasLoaded: Boolean(customerId && token && data !== undefined),
    isLoading,
    removingId: current?.removingId ?? null,
    error: !customerId
      ? "Vui lòng sử dụng tài khoản khách hàng để xem sách yêu thích."
      : current?.error ||
        (loadError
          ? getApiErrorMessage(
              loadError,
              "Không thể tải sách yêu thích. Vui lòng thử lại.",
            )
          : null),
    reload,
    remove,
  };
}
