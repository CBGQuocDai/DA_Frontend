"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Headphones, Heart, RefreshCw, X } from "lucide-react";
import { ROUTES } from "@/src/shared/constants";
import { BookCover } from "../book";
import { EmptyState, Spinner } from "@/src/presentation/components/common";
import type { FavoriteBooksState } from "@/src/presentation/hooks/customer/useFavoriteBooks";
import { TabHeader } from "./ProfileParts";
import type { PurchasedBookItem } from "./profile.types";

const BrowseBooksLink: React.FC<{ label: string }> = ({ label }) => (
  <Link
    href={ROUTES.CUSTOMER.BOOKS}
    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-md shadow-accent/30 transition-all"
  >
    {label}
  </Link>
);

interface FavoritesTabProps {
  state: FavoriteBooksState;
  onRemove: (id: number) => void;
  onReload: () => void;
}

const FAVORITES_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(128px,1fr))] sm:gap-4";

export function FavoritesTab({ state, onRemove, onReload }: FavoritesTabProps) {
  const { items, hasLoaded, isLoading, removingId, error } = state;
  const busy = isLoading || removingId !== null;

  return (
    <div className="space-y-6">
      <TabHeader
        eyebrow="Thư viện cá nhân"
        title="Sách yêu thích"
        aside={
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {hasLoaded && (
              <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500">
                {items.length} cuốn sách
              </span>
            )}
            <button
              type="button"
              onClick={onReload}
              disabled={busy}
              aria-label="Tải lại sách yêu thích"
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
            aria-label="Đang tải sách yêu thích"
            className={FAVORITES_GRID_CLASS}
          >
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className="w-full max-w-[156px] animate-pulse motion-reduce:animate-none"
              >
                <div className="aspect-[3/4.2] w-full rounded-xl border border-slate-200 bg-slate-200" />
                <div className="mt-2 h-3.5 w-3/4 rounded bg-slate-200" />
              </div>
            ))}
            <span className="sr-only">Đang tải sách yêu thích…</span>
          </div>
        )
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-8 w-8" />}
          title="Chưa có cuốn sách nào trong danh sách yêu thích"
          description="Khám phá kho sách nói và bấm nút tim để lưu lại những cuốn sách bạn yêu thích."
          action={<BrowseBooksLink label="Khám phá sách nói ngay" />}
        />
      ) : (
        <div className={FAVORITES_GRID_CLASS}>
          {items.map((item) => {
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
              <article
                key={item.id}
                className="group block w-full max-w-[156px] min-w-0"
              >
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

                  {!item.available && (
                    <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm">
                      Chưa khả dụng
                    </span>
                  )}
                </div>

                <div className="mt-2">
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
          })}
        </div>
      )}
    </div>
  );
}

export const PurchasedTab: React.FC<{ items: PurchasedBookItem[] }> = ({
  items,
}) => (
  <div className="space-y-6">
    <TabHeader
      eyebrow="Thư viện bản quyền"
      title="Sách đã mua"
      aside={
        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl self-start sm:self-auto">
          {items.length} cuốn đã sở hữu
        </span>
      }
    />

    {items.length === 0 ? (
      <EmptyState
        icon={<BookOpen className="w-8 h-8" />}
        title="Bạn chưa mua cuốn sách bản quyền nào"
        description="Mua sách để sở hữu trọn bộ audio chất lượng cao."
        action={<BrowseBooksLink label="Xem kho sách nói" />}
      />
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-2xl border border-slate-200/90 hover:border-emerald-300 hover:shadow-lg transition-all duration-300 bg-white flex gap-4 items-center group"
          >
            <div className="w-20 h-28 flex-shrink-0 rounded-xl overflow-hidden shadow-md bg-slate-100">
              <BookCover
                title={item.title}
                author={item.author}
                coverImage={item.coverImage}
              />
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Đã mua ✓
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {item.orderCode}
                </span>
              </div>
              <Link href={ROUTES.CUSTOMER.BOOK_DETAIL(item.id)}>
                <h4
                  className="font-bold text-sm text-slate-900 group-hover:text-accent transition-colors truncate"
                  title={item.title}
                >
                  {item.title}
                </h4>
              </Link>
              <p className="text-xs text-slate-500 truncate">{item.author}</p>
              <div className="text-[11px] text-slate-400 flex items-center gap-3 pt-1">
                <span>Ngày mua: {item.purchaseDate}</span>
                <span>•</span>
                <span className="font-semibold text-slate-700">
                  {item.totalChapters} chương
                </span>
              </div>
              <div className="pt-2">
                <Link
                  href={ROUTES.CUSTOMER.BOOK_DETAIL(item.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm transition-all"
                >
                  Nghe trọn bộ <Headphones className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);
