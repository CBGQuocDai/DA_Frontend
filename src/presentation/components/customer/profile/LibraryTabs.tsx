"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Heart, RefreshCw, X } from "lucide-react";
import { ROUTES } from "@/src/shared/constants";
import { BookCover } from "../book";
import { EmptyState, Spinner } from "@/src/presentation/components/common";
import type { FavoriteBooksState } from "@/src/presentation/hooks/customer/useFavoriteBooks";
import type { PurchasedBooksState } from "@/src/presentation/hooks/customer/usePurchasedBooks";
import { TabHeader } from "./ProfileParts";
import type { ProfileBookItem } from "./profile.types";

const BrowseBooksLink: React.FC<{ label: string }> = ({ label }) => (
  <Link
    href={ROUTES.CUSTOMER.BOOKS}
    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-md shadow-accent/30 transition-all"
  >
    {label}
  </Link>
);

const LIBRARY_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(116px,1fr))] sm:gap-3.5";

interface ProfileBookCardProps {
  item: ProfileBookItem;
  overlay?: React.ReactNode;
}

const ProfileBookCard: React.FC<ProfileBookCardProps> = ({ item, overlay }) => {
  const cover = (
    <BookCover
      title={item.title}
      coverImage={item.coverImage}
      className={
        item.available
          ? "transition-transform duration-500 group-hover:scale-105"
          : "opacity-75"
      }
    />
  );

  return (
    <article className="group block w-full max-w-[124px] min-w-0">
      <div className="relative aspect-[3/4.2] w-full overflow-hidden rounded-xl border border-slate-200/90 bg-slate-100 shadow-md shadow-slate-200/80 transition-all duration-300 group-hover:scale-[1.03] group-hover:shadow-xl group-hover:shadow-accent/15">
        {item.available ? (
          <Link
            href={ROUTES.CUSTOMER.BOOK_DETAIL(item.id)}
            aria-label={`Xem sách ${item.title}`}
            className="block h-full w-full"
          >
            {cover}
          </Link>
        ) : (
          cover
        )}
        {overlay}
        {!item.available && (
          <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm">
            Chưa khả dụng
          </span>
        )}
      </div>

      <div className="mt-1.5">
        {item.available ? (
          <Link
            href={ROUTES.CUSTOMER.BOOK_DETAIL(item.id)}
            title={item.title}
            className="block truncate text-xs font-bold text-slate-900 transition-colors group-hover:text-accent"
          >
            {item.title}
          </Link>
        ) : (
          <div
            title={item.title}
            className="truncate text-xs font-bold text-slate-400"
          >
            {item.title}
          </div>
        )}
      </div>
    </article>
  );
};

interface LibraryBooksState {
  items: ProfileBookItem[];
  hasLoaded: boolean;
  isLoading: boolean;
  error: string | null;
}

interface LibraryBooksSectionProps {
  eyebrow: string;
  title: string;
  countText: string;
  countClassName: string;
  reloadAriaLabel: string;
  loadingAriaLabel: string;
  state: LibraryBooksState;
  busy?: boolean;
  onReload: () => void;
  emptyIcon: React.ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  emptyActionLabel: string;
  renderOverlay?: (item: ProfileBookItem) => React.ReactNode;
}

const LibraryBooksSection: React.FC<LibraryBooksSectionProps> = ({
  eyebrow,
  title,
  countText,
  countClassName,
  reloadAriaLabel,
  loadingAriaLabel,
  state,
  busy = state.isLoading,
  onReload,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  renderOverlay,
}) => {
  const { items, hasLoaded, isLoading, error } = state;

  return (
    <div className="space-y-6">
      <TabHeader
        eyebrow={eyebrow}
        title={title}
        aside={
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {hasLoaded && <span className={countClassName}>{countText}</span>}
            <button
              type="button"
              onClick={onReload}
              disabled={busy}
              aria-label={reloadAriaLabel}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:border-rose-300 hover:text-accent disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin motion-reduce:animate-none" : ""}`}
              />
            </button>
          </div>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm leading-6 text-rose-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={onReload}
            disabled={busy}
            className="mt-1 font-semibold underline disabled:opacity-50"
          >
            Thử tải lại
          </button>
        </div>
      )}

      {!hasLoaded ? (
        !error && (
          <div
            role="status"
            aria-label={loadingAriaLabel}
            className={LIBRARY_GRID_CLASS}
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="w-full max-w-[124px] animate-pulse motion-reduce:animate-none"
              >
                <div className="aspect-[3/4.2] w-full rounded-xl border border-slate-200 bg-slate-200" />
                <div className="mt-1.5 h-3.5 w-3/4 rounded bg-slate-200" />
              </div>
            ))}
            <span className="sr-only">{loadingAriaLabel}…</span>
          </div>
        )
      ) : items.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={<BrowseBooksLink label={emptyActionLabel} />}
        />
      ) : (
        <div className={LIBRARY_GRID_CLASS}>
          {items.map((item) => (
            <ProfileBookCard
              key={item.id}
              item={item}
              overlay={renderOverlay?.(item)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface FavoritesTabProps {
  state: FavoriteBooksState;
  onRemove: (id: number) => void;
  onReload: () => void;
}

export function FavoritesTab({ state, onRemove, onReload }: FavoritesTabProps) {
  const { items, isLoading, removingId } = state;
  const busy = isLoading || removingId !== null;

  return (
    <LibraryBooksSection
      eyebrow="Thư viện cá nhân"
      title="Sách yêu thích"
      countText={`${items.length} cuốn sách`}
      countClassName="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500"
      reloadAriaLabel="Tải lại sách yêu thích"
      loadingAriaLabel="Đang tải sách yêu thích"
      state={state}
      busy={busy}
      onReload={onReload}
      emptyIcon={<Heart className="h-8 w-8" />}
      emptyTitle="Chưa có cuốn sách nào trong danh sách yêu thích"
      emptyDescription="Khám phá kho sách nói và bấm nút tim để lưu lại những cuốn sách bạn yêu thích."
      emptyActionLabel="Khám phá sách nói ngay"
      renderOverlay={(item) => (
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          disabled={busy}
          aria-label={`Bỏ yêu thích ${item.title}`}
          title="Bỏ yêu thích"
          className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-accent shadow-sm transition-colors hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {removingId === item.id ? (
            <Spinner className="h-3 w-3" />
          ) : (
            <X className="h-3.5 w-3.5" />
          )}
        </button>
      )}
    />
  );
}

interface PurchasedTabProps {
  state: PurchasedBooksState;
  onReload: () => void;
}

export function PurchasedTab({ state, onReload }: PurchasedTabProps) {
  return (
    <LibraryBooksSection
      eyebrow="Thư viện bản quyền"
      title="Sách đã mua"
      countText={`${state.items.length} cuốn đã sở hữu`}
      countClassName="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"
      reloadAriaLabel="Tải lại sách đã mua"
      loadingAriaLabel="Đang tải sách đã mua"
      state={state}
      onReload={onReload}
      emptyIcon={<BookOpen className="h-8 w-8" />}
      emptyTitle="Bạn chưa mua cuốn sách bản quyền nào"
      emptyDescription="Mua sách để sở hữu trọn bộ audio chất lượng cao."
      emptyActionLabel="Xem kho sách nói"
    />
  );
}
