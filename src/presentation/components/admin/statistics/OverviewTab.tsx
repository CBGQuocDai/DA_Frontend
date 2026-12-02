'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Star } from 'lucide-react';
import type { BookStatus, Statistics, StatisticsMonth } from '@/src/shared/types';
import { ROUTES } from '@/src/shared/constants';
import { bookStatusConfig } from '@/src/presentation/utils/admin';
import { formatVnd } from '@/src/shared/utils';
import { Delta } from './Delta';
import { RangeToggle, RevenueChart, type MonthRange } from './RevenueChart';
import { changePercent, formatCount, formatPercent, monthProgress, parseMonth } from './format';

interface OverviewTabProps {
  statistics: Statistics;
  range: MonthRange;
  onRangeChange: (range: MonthRange) => void;
  /** Lúc tải số liệu; dùng để biết tháng cuối còn đang chạy hay đã kết thúc */
  now: Date;
}

/** Doanh thu theo tháng kèm chi tiết tháng đang chọn, rồi tới khách hàng, đánh giá và kho sách. */
export const OverviewTab: React.FC<OverviewTabProps> = ({ statistics, range, onRangeChange, now }) => {
  const { overview, months: allMonths, bookStatus } = statistics;
  const months = allMonths.slice(-range);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const foundIndex = months.findIndex((m) => m.month === selectedKey);
  const selected = foundIndex >= 0 ? foundIndex : months.length - 1;
  const point = months[selected];
  const progress = point ? monthProgress(point.month, now) : null;
  const lastProgress = months.length ? monthProgress(months[months.length - 1].month, now) : null;
  // Tháng liền trước lấy từ chuỗi đầy đủ để tháng đầu của khoảng 6 tháng vẫn có cái để so
  const previous = point ? allMonths[allMonths.findIndex((m) => m.month === point.month) - 1] : undefined;

  const revenue = months.reduce((sum, m) => sum + m.revenue, 0);
  const purchases = months.reduce((sum, m) => sum + m.purchases, 0);

  return (
    <div className="space-y-5">
      <section aria-labelledby="revenue-heading" className="overflow-hidden rounded-2xl border border-border bg-surface">
        <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2 id="revenue-heading" className="text-[15px] font-semibold text-text-primary">
              Doanh thu
            </h2>
            <p className="mt-1 max-w-prose text-sm text-text-secondary">
              <span className="font-semibold text-text-primary tabular-nums">{formatVnd(revenue)}</span> từ{' '}
              <span className="tabular-nums">{formatCount(purchases)}</span> lượt mua trong {range} tháng gần nhất, tính
              theo ngày khách thanh toán.
            </p>
          </div>
          <RangeToggle value={range} onChange={onRangeChange} />
        </header>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="h-80 px-3 pb-4 pt-6 sm:px-5 lg:h-[22rem]">
            <RevenueChart
              months={months}
              selected={selected}
              onSelect={(i) => setSelectedKey(months[i].month)}
              inProgress={lastProgress !== null}
            />
          </div>
          {point && <MonthLedger point={point} previous={previous} progress={progress} />}
        </div>

        {lastProgress && (
          <p className="flex items-center gap-2 border-t border-border-light px-5 py-3 text-xs text-text-muted sm:px-6">
            <span className="inline-block h-2.5 w-3.5 rounded-sm border-[1.5px] border-b-0 border-dashed border-accent/50" aria-hidden="true" />
            Khung nét đứt ở tháng đang diễn ra là doanh thu cả tháng trước, để so tiến độ.
          </p>
        )}
      </section>

      <section aria-label="Khách hàng, đánh giá và kho sách" className="grid rounded-2xl border border-border bg-surface md:grid-cols-3">
        <Vital title="Khách hàng">
          <CustomersVital customers={overview.customers} buyers={overview.buyers} />
        </Vital>
        <Vital title="Đánh giá trung bình">
          <RatingVital rating={overview.averageRating} reviews={overview.reviews} />
        </Vital>
        <Vital title="Kho sách">
          <CatalogVital bookStatus={bookStatus} />
        </Vital>
      </section>
    </div>
  );
};

interface MonthLedgerProps {
  point: StatisticsMonth;
  previous?: StatisticsMonth;
  progress: { day: number; days: number } | null;
}

/** Cột bên phải biểu đồ: số liệu của tháng đang chọn và cách nó so với tháng trước. */
const MonthLedger: React.FC<MonthLedgerProps> = ({ point, previous, progress }) => {
  const label = parseMonth(point.month);
  const previousLabel = previous ? parseMonth(previous.month) : null;
  const change = previous ? changePercent(point.revenue, previous.revenue) : null;
  const average = point.purchases > 0 ? point.revenue / point.purchases : null;

  return (
    <aside
      aria-live="polite"
      className="flex flex-col border-t border-border-light bg-bg/60 px-5 py-5 sm:px-6 lg:border-l lg:border-t-0"
    >
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-text-secondary">
        <span className="first-letter:uppercase">{label.long}</span>
        {progress && (
          <span className="rounded-full bg-accent-light px-2 py-0.5 text-[11px] font-semibold text-accent">Đang diễn ra</span>
        )}
      </p>
      <p className="mt-2 text-[2rem] font-bold leading-tight tracking-tight text-text-primary tabular-nums">
        {formatVnd(point.revenue)}
      </p>

      <div className="mt-2 min-h-10 text-xs leading-relaxed text-text-muted">
        {progress ? (
          <>
            <p>
              Đã qua {progress.day} trên {progress.days} ngày.
              {previous && previousLabel && previous.revenue > 0
                ? point.revenue > 0
                  ? ` Đã bằng ${formatPercent((point.revenue / previous.revenue) * 100)} doanh thu cả tháng ${previousLabel.month} (${formatVnd(previous.revenue)}).`
                  : ` Chưa có đơn thanh toán; cả tháng ${previousLabel.month} thu ${formatVnd(previous.revenue)}.`
                : ''}
            </p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <div className="h-full rounded-full bg-accent/60" style={{ width: `${(progress.day / progress.days) * 100}%` }} />
            </div>
          </>
        ) : change !== null && previousLabel ? (
          <Delta value={change} format={formatPercent} suffix={`so với tháng ${previousLabel.month}`} />
        ) : previousLabel ? (
          point.revenue > 0 ? `Tháng ${previousLabel.month} chưa có doanh thu để so.` : `Không có đơn thanh toán trong tháng.`
        ) : null}
      </div>

      <dl className="mt-auto divide-y divide-border-light border-t border-border pt-1 text-sm">
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-text-secondary">Lượt mua</dt>
          <dd className="flex items-baseline gap-2">
            {!progress && previous && (
              <Delta value={point.purchases - previous.purchases} format={formatCount} className="text-[11px]" />
            )}
            <span className="font-semibold text-text-primary tabular-nums">{formatCount(point.purchases)}</span>
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-2.5">
          <dt className="text-text-secondary">Trung bình mỗi lượt</dt>
          <dd className="font-semibold text-text-primary tabular-nums">
            {average !== null ? formatVnd(average) : <span className="font-normal text-text-muted">Chưa có</span>}
          </dd>
        </div>
      </dl>
    </aside>
  );
};

const Vital: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="min-w-0 border-border-light p-5 sm:p-6 [&:not(:first-child)]:border-t md:[&:not(:first-child)]:border-l md:[&:not(:first-child)]:border-t-0">
    <h3 className="text-sm font-medium text-text-secondary">{title}</h3>
    <div className="mt-2">{children}</div>
  </div>
);

const BigNumber: React.FC<{ children: React.ReactNode; unit?: string }> = ({ children, unit }) => (
  <p className="text-3xl font-bold tracking-tight text-text-primary tabular-nums">
    {children}
    {unit && <span className="ml-1.5 text-sm font-medium tracking-normal text-text-muted">{unit}</span>}
  </p>
);

const CustomersVital: React.FC<{ customers: number; buyers: number }> = ({ customers, buyers }) => {
  const share = customers > 0 ? (buyers / customers) * 100 : 0;
  return (
    <>
      <BigNumber unit="tài khoản">{formatCount(customers)}</BigNumber>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border-light" aria-hidden="true">
        <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
      </div>
      <p className="mt-2 text-xs text-text-muted">
        <span className="font-medium text-text-secondary tabular-nums">{formatCount(buyers)}</span> người đã mua ít nhất
        một sách ({formatPercent(share)})
      </p>
    </>
  );
};

const RatingVital: React.FC<{ rating: number; reviews: number }> = ({ rating, reviews }) =>
  reviews > 0 ? (
    <>
      <BigNumber unit="/ 5">{rating.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</BigNumber>
      <div className="relative mt-3 inline-flex" role="img" aria-label={`${rating} trên 5 sao`}>
        <Stars className="text-border" />
        <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
          <Stars className="fill-warning text-warning" />
        </div>
      </div>
      <p className="mt-1.5 text-xs text-text-muted">Từ {formatCount(reviews)} đánh giá của khách hàng</p>
    </>
  ) : (
    <>
      <BigNumber>
        <span className="text-text-muted">Chưa có</span>
      </BigNumber>
      <p className="mt-2 text-xs text-text-muted">Điểm sẽ hiện khi khách hàng đánh giá sách đầu tiên.</p>
    </>
  );

const Stars: React.FC<{ className: string }> = ({ className }) => (
  <span className="flex gap-0.5" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((i) => (
      <Star key={i} className={`h-4 w-4 flex-shrink-0 ${className}`} strokeWidth={1.5} />
    ))}
  </span>
);

/** Thứ tự và màu của các phần; nhãn lấy từ badge trạng thái để hai nơi hiển thị giống nhau */
const STATUS_PARTS: { key: BookStatus; color: string }[] = [
  { key: 'PUBLISHED', color: 'bg-success' },
  { key: 'UNPUBLISHED', color: 'bg-text-muted' },
  { key: 'PROCESSING', color: 'bg-warning' },
  { key: 'FAILED', color: 'bg-error' },
];

const CatalogVital: React.FC<{ bookStatus: Record<BookStatus, number> }> = ({ bookStatus }) => {
  const parts = STATUS_PARTS.map((part) => ({
    ...part,
    label: bookStatusConfig[part.key].label,
    value: bookStatus[part.key] ?? 0,
  }));
  const total = parts.reduce((sum, part) => sum + part.value, 0);

  return (
    <>
      <BigNumber unit="cuốn">{formatCount(total)}</BigNumber>
      <div
        className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-border-light"
        role="img"
        aria-label={parts.map((part) => `${part.label}: ${part.value}`).join(', ')}
      >
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <div key={part.key} className={`${part.color} h-full`} style={{ flexGrow: part.value }} />
          ))}
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {parts.map((part) => (
          <li key={part.key} className={`flex items-center gap-1.5 ${part.value > 0 ? 'text-text-secondary' : 'text-text-muted'}`}>
            <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${part.color}`} aria-hidden="true" />
            <span className="truncate">{part.label}</span>
            <span className={`ml-auto tabular-nums ${part.value > 0 ? 'font-medium text-text-primary' : ''}`}>
              {formatCount(part.value)}
            </span>
          </li>
        ))}
      </ul>
      {bookStatus.FAILED > 0 && (
        <Link
          href={ROUTES.ADMIN.MANAGE_BOOK}
          className="mt-3 flex items-start gap-2 rounded-lg bg-error-light px-3 py-2 text-xs text-error hover:underline"
        >
          <AlertTriangle className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
          {bookStatus.FAILED} sách xử lý lỗi, mở Quản lý sách để xem lại
        </Link>
      )}
    </>
  );
};
