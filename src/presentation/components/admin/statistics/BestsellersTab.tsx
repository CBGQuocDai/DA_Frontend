'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { BestsellerPeriod, Book, Category, PaginatedResponse } from '@/src/shared/types';
import { ROUTES } from '@/src/shared/constants';
import { ErrorState, Pagination } from '@/src/presentation/components/common';
import { BookThumbnail } from '@/src/presentation/components/admin/book/BookThumbnail';
import type { Bestsellers } from '@/src/presentation/hooks/admin';
import { formatBookPrice, getApiErrorMessage } from '@/src/shared/utils';
import { Delta } from './Delta';
import { formatCount, formatPercent } from './format';

/** `during` dùng để kết thúc câu ("6 lượt mua …"); `previous` là tên kỳ được đem ra so sánh. */
const PERIODS: { id: BestsellerPeriod; label: string; during: string; previous: string }[] = [
  { id: 'WEEK', label: '7 ngày', during: 'trong 7 ngày qua', previous: '7 ngày trước đó' },
  { id: 'MONTH', label: '30 ngày', during: 'trong 30 ngày qua', previous: '30 ngày trước đó' },
  { id: 'QUARTER', label: '3 tháng', during: 'trong 3 tháng qua', previous: '3 tháng trước đó' },
  { id: 'YEAR', label: '12 tháng', during: 'trong 12 tháng qua', previous: '12 tháng trước đó' },
  { id: 'ALL', label: 'Từ trước đến nay', during: 'từ trước đến nay', previous: '' },
];

const CATEGORY_ROWS = 8;

/**
 * Thay đổi so với kỳ trước của một dòng: "Mới" khi kỳ trước chưa ai mua,
 * không hiện gì khi xem toàn thời gian (không có kỳ trước).
 */
const RowTrend: React.FC<{ current: number; previous?: number | null }> = ({ current, previous }) => {
  if (previous == null) return null;
  if (previous === 0 && current > 0) {
    return (
      <span
        className="rounded-full bg-accent-light px-2 py-0.5 text-[11px] font-semibold text-accent"
        title="Kỳ trước chưa có lượt mua nào"
      >
        Mới
      </span>
    );
  }
  if (current === previous) {
    return (
      <span className="text-[11px] text-text-muted tabular-nums" title="Bằng kỳ trước">
        ±0
      </span>
    );
  }
  return <Delta value={current - previous} format={formatCount} className="text-[11px]" />;
};

const ShowMore: React.FC<{ hidden: number; expanded: boolean; onToggle: () => void; noun: string }> = ({
  hidden,
  expanded,
  onToggle,
  noun,
}) =>
  hidden > 0 ? (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="mt-3 rounded text-xs font-medium text-accent hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-accent"
    >
      {expanded ? 'Thu gọn' : `Xem thêm ${hidden} ${noun}`}
    </button>
  ) : null;

interface BookRankingProps {
  books?: PaginatedResponse<Book>;
  error?: unknown;
  isRefreshing: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  /** Tổng lượt mua của kỳ: mẫu số của tỷ lệ và độ dài thanh, nên mọi trang dùng chung một thang đo */
  total: number;
  hasPrevious: boolean;
}

/** Bảng xếp hạng mọi sách được mua trong kỳ, phân trang ở backend; hạng tính tiếp theo trang. */
const BookRanking: React.FC<BookRankingProps> = ({ books, error, isRefreshing, onRetry, onPageChange, total, hasPrevious }) => {
  if (error && !books) {
    return <ErrorState message={getApiErrorMessage(error, 'Chưa tải được bảng xếp hạng sách.')} onRetry={onRetry} />;
  }
  if (!books) {
    return (
      <div className="space-y-3 pt-2" aria-label="Đang tải">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-14 rounded-lg bg-bg animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    );
  }

  const first = books.page * books.pageSize;

  return (
    <div aria-busy={isRefreshing}>
      <div className="hidden items-center gap-4 border-b border-border pb-2 text-xs text-text-muted sm:flex">
        <span className="flex-1 pl-10">Sách</span>
        <span className="w-44">Lượt mua</span>
        {hasPrevious && <span className="w-16 text-right">So kỳ trước</span>}
      </div>
      <ol start={first + 1} className={`divide-y divide-border-light transition-opacity ${isRefreshing ? 'opacity-50' : ''}`}>
        {books.content.map((book, index) => {
          const purchases = book.purchases ?? 0;
          const rank = first + index + 1;
          const share = total > 0 ? (purchases / total) * 100 : 0;
          return (
            <li key={book.id}>
              <Link
                href={ROUTES.ADMIN.BOOK_DETAIL(book.id)}
                className="group flex items-center gap-4 rounded-md py-3 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={`w-7 flex-shrink-0 text-right font-bold tabular-nums ${rank >= 100 ? 'text-sm' : 'text-lg'} ${rank === 1 ? 'text-accent' : 'text-text-muted'}`}
                  >
                    {rank}
                  </span>
                  <BookThumbnail
                    title={book.title}
                    coverImage={book.coverImage?.url}
                    className="h-14 w-10 rounded shadow-sm"
                    iconClassName="h-4 w-4"
                  />
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-medium text-text-primary group-hover:text-accent">
                      {book.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-text-muted tabular-nums">{formatBookPrice(book)}</span>
                  </span>
                </span>
                <span className="flex flex-shrink-0 items-center gap-2.5 sm:w-44">
                  <span className="hidden h-2 flex-1 overflow-hidden rounded-full bg-border-light sm:block" aria-hidden="true">
                    <span
                      className={`block h-full rounded-full ${rank === 1 ? 'bg-accent' : 'bg-accent/45'}`}
                      style={{ width: `${share}%` }}
                    />
                  </span>
                  <span className="text-right sm:w-12">
                    <span className="block text-sm font-semibold text-text-primary tabular-nums">{formatCount(purchases)}</span>
                    <span className="block text-[11px] text-text-muted tabular-nums">{formatPercent(share)}</span>
                    {/* Màn hẹp không đủ chỗ cho cột riêng nên mức thay đổi nằm dưới tỷ lệ */}
                    {hasPrevious && (
                      <span className="mt-0.5 block sm:hidden">
                        <RowTrend current={purchases} previous={book.previousPurchases} />
                      </span>
                    )}
                  </span>
                </span>
                {hasPrevious && (
                  <span className="hidden w-16 justify-end sm:flex">
                    <RowTrend current={purchases} previous={book.previousPurchases} />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
      {books.total > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border-light pt-3">
          <span className="text-xs text-text-muted tabular-nums">
            {books.totalPage > 1
              ? `Hạng ${first + 1}–${first + books.content.length} trên ${formatCount(books.total)} sách được mua`
              : `${formatCount(books.total)} sách được mua`}
          </span>
          {books.totalPage > 1 && (
            <Pagination page={books.page} totalPage={books.totalPage} onPageChange={onPageChange} className="" />
          )}
        </div>
      )}
    </div>
  );
};

const CategoryShares: React.FC<{ categories: Category[]; total: number }> = ({ categories, total }) => {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? categories : categories.slice(0, CATEGORY_ROWS);
  const max = Math.max(...categories.map((c) => c.purchases ?? 0), 1);

  return (
    <div>
      <ol className="space-y-4">
        {visible.map((category) => {
          const purchases = category.purchases ?? 0;
          return (
            <li key={category.id}>
              <div className="flex items-baseline gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{category.name}</span>
                <RowTrend current={purchases} previous={category.previousPurchases} />
                <span className="w-9 text-right font-semibold tabular-nums text-text-primary">{formatCount(purchases)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border-light" aria-hidden="true">
                  <div className="h-full rounded-full bg-accent/70" style={{ width: `${(purchases / max) * 100}%` }} />
                </div>
                <span className="w-9 text-right text-[11px] text-text-muted tabular-nums">
                  {formatPercent(total > 0 ? (purchases / total) * 100 : 0)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <ShowMore
        hidden={categories.length - CATEGORY_ROWS}
        expanded={expanded}
        onToggle={() => setExpanded((v) => !v)}
        noun="thể loại"
      />
    </div>
  );
};

interface BestsellersTabProps {
  period: BestsellerPeriod;
  onPeriodChange: (period: BestsellerPeriod) => void;
  bestsellers?: Bestsellers;
  error?: unknown;
  isRefreshing: boolean;
  onRetry: () => void;
  books?: PaginatedResponse<Book>;
  booksError?: unknown;
  booksRefreshing: boolean;
  onBooksRetry: () => void;
  onBookPageChange: (page: number) => void;
}

/** Sách và thể loại được mua nhiều nhất trong kỳ đã chọn, và tăng hay giảm so với kỳ liền trước. */
export const BestsellersTab: React.FC<BestsellersTabProps> = ({
  period,
  onPeriodChange,
  bestsellers,
  error,
  isRefreshing,
  onRetry,
  books,
  booksError,
  booksRefreshing,
  onBooksRetry,
  onBookPageChange,
}) => {
  const selected = PERIODS.find((p) => p.id === period) ?? PERIODS[1];
  const trend = bestsellers?.trend;
  const hasPrevious = trend?.previousPurchases != null;

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Khoảng thời gian"
        className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PERIODS.map((p) => {
          const active = p.id === period;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => onPeriodChange(p.id)}
              className={`h-9 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                active
                  ? 'border-text-primary bg-text-primary text-white'
                  : 'border-border bg-surface text-text-secondary hover:border-text-muted hover:text-text-primary'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <section
        aria-labelledby="bestsellers-heading"
        aria-busy={!bestsellers || isRefreshing}
        className={`rounded-2xl border border-border bg-surface transition-opacity ${isRefreshing ? 'opacity-60' : ''}`}
      >
        {error && !bestsellers ? (
          <div className="p-5">
            <ErrorState message={getApiErrorMessage(error, 'Chưa tải được danh sách bán chạy.')} onRetry={onRetry} />
          </div>
        ) : !bestsellers || !trend ? (
          <div className="space-y-6 p-6" aria-label="Đang tải">
            <div className="h-12 w-72 max-w-full rounded-lg bg-bg animate-pulse motion-reduce:animate-none" />
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
              {[6, 5].map((rows) => (
                <div key={rows} className="space-y-3">
                  {Array.from({ length: rows }, (_, i) => (
                    <div key={i} className="h-12 rounded-lg bg-bg animate-pulse motion-reduce:animate-none" />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <header className="border-b border-border-light px-5 py-5 sm:px-6">
              <h2 id="bestsellers-heading" className="sr-only">
                Bán chạy {selected.during}
              </h2>
              <p className="flex flex-wrap items-baseline gap-x-2 text-text-secondary">
                <span className="text-[2rem] font-bold leading-none tracking-tight text-text-primary tabular-nums">
                  {formatCount(trend.purchases)}
                </span>
                <span className="text-sm">lượt mua {selected.during}</span>
              </p>
              {hasPrevious && (
                <p className="mt-2 text-xs text-text-muted">
                  <Delta
                    value={trend.purchases - (trend.previousPurchases ?? 0)}
                    format={formatCount}
                    suffix={`so với ${selected.previous} (${formatCount(trend.previousPurchases ?? 0)} lượt mua)`}
                  />
                </p>
              )}
            </header>

            {trend.purchases === 0 ? (
              <p className="px-6 py-14 text-center text-sm text-text-muted">
                Chưa có lượt mua nào {selected.during}. Chọn một khoảng dài hơn để xem sách bán chạy.
              </p>
            ) : (
              <div className="grid lg:grid-cols-[minmax(0,1fr)_21rem]">
                <div className="min-w-0 px-5 py-5 sm:px-6">
                  <h3 className="mb-3 text-[15px] font-semibold text-text-primary">Sách bán chạy</h3>
                  <BookRanking
                    books={books}
                    error={booksError}
                    isRefreshing={booksRefreshing}
                    onRetry={onBooksRetry}
                    onPageChange={onBookPageChange}
                    total={trend.purchases}
                    hasPrevious={hasPrevious}
                  />
                </div>
                <div className="min-w-0 border-t border-border-light bg-bg/60 px-5 py-5 sm:px-6 lg:border-l lg:border-t-0">
                  <h3 className="mb-4 text-[15px] font-semibold text-text-primary">Thể loại được mua nhiều</h3>
                  <CategoryShares key={period} categories={bestsellers.categories} total={trend.purchases} />
                  <p className="mt-5 text-xs leading-relaxed text-text-muted">
                    Tỷ lệ tính trên tổng lượt mua của kỳ. Sách thuộc nhiều thể loại được tính ở từng thể loại, nên tổng
                    có thể vượt 100%.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
