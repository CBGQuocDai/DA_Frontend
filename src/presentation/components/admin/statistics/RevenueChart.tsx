'use client';

import React from 'react';
import type { StatisticsMonth } from '@/src/shared/types';
import { formatVnd } from '@/src/shared/utils';
import { formatCompact, formatCount, niceCeil, parseMonth } from './format';

const MONTH_RANGES = [6, 12] as const;
export type MonthRange = (typeof MONTH_RANGES)[number];

/** Nút chuyển 6 / 12 tháng; đặt ở dòng tiêu đề của phần mà nó lọc. */
export const RangeToggle: React.FC<{ value: MonthRange; onChange: (range: MonthRange) => void }> = ({
  value,
  onChange,
}) => (
  <div role="group" aria-label="Số tháng hiển thị" className="inline-flex rounded-lg bg-bg p-0.5 border border-border">
    {MONTH_RANGES.map((range) => (
      <button
        key={range}
        type="button"
        onClick={() => onChange(range)}
        aria-pressed={value === range}
        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-accent ${
          value === range ? 'bg-surface text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        {range} tháng
      </button>
    ))}
  </div>
);

const TICKS = 4;

interface RevenueChartProps {
  months: StatisticsMonth[];
  /** Vị trí tháng đang được chọn trong `months` */
  selected: number;
  onSelect: (index: number) => void;
  /** Tháng cuối chưa kết thúc: vẽ thêm khung nét đứt bằng doanh thu tháng trước để thấy còn cách bao xa */
  inProgress: boolean;
}

/**
 * Cột doanh thu từng tháng. Mỗi cột là một nút: bấm hoặc dùng phím mũi tên để chọn tháng,
 * phần chi tiết của tháng hiện ở cạnh biểu đồ.
 */
export const RevenueChart: React.FC<RevenueChartProps> = ({ months, selected, onSelect, inProgress }) => {
  const lastIndex = months.length - 1;
  const target = inProgress && lastIndex > 0 ? months[lastIndex - 1].revenue : 0;
  const max = niceCeil(Math.max(...months.map((m) => m.revenue), target, 0));
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => (max / TICKS) * (TICKS - i));
  const hasRevenue = months.some((m) => m.revenue > 0);
  const height = (value: number) => `${(value / max) * 100}%`;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const jump = e.key === 'Home' ? 0 : e.key === 'End' ? lastIndex : null;
    if (!step && jump === null) return;
    e.preventDefault();
    const next = jump ?? Math.min(Math.max(selected + step, 0), lastIndex);
    onSelect(next);
    (e.currentTarget.parentElement?.parentElement?.children[next]?.firstElementChild as HTMLElement | null)?.focus();
  };

  return (
    <div className="flex h-full min-h-64 flex-col">
      <div className="relative flex min-h-0 flex-1">
        <div className="-my-1.5 w-11 flex flex-col justify-between pr-2 text-right text-[11px] tabular-nums text-text-muted" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick}>{hasRevenue ? formatCompact(tick) : tick === 0 ? '0' : ''}</span>
          ))}
        </div>

        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {ticks.map((tick) => (
              <div key={tick} className={`h-px ${tick === 0 ? 'bg-border' : 'bg-border-light'}`} />
            ))}
          </div>

          {!hasRevenue && (
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-text-muted">
              Chưa có đơn nào được thanh toán trong {months.length} tháng gần đây
            </p>
          )}

          <ol className="absolute inset-0 flex" aria-label={`Doanh thu ${months.length} tháng gần đây`}>
            {months.map((point, i) => {
              const label = parseMonth(point.month);
              const isSelected = i === selected;
              const isRunning = inProgress && i === lastIndex;
              return (
                <li key={point.month} className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onSelect(i)}
                    onKeyDown={onKeyDown}
                    tabIndex={isSelected ? 0 : -1}
                    aria-pressed={isSelected}
                    aria-label={`${label.long}${isRunning ? ' (đang diễn ra)' : ''}: ${formatVnd(point.revenue)}, ${formatCount(point.purchases)} lượt mua`}
                    className="group relative flex h-full w-full cursor-pointer items-end justify-center rounded-md focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span
                      className={`absolute inset-x-0.5 inset-y-0 rounded-md transition-colors ${
                        isSelected ? 'bg-accent-light' : 'group-hover:bg-border-light/70'
                      }`}
                      aria-hidden="true"
                    />
                    {isRunning && target > 0 && (
                      <span
                        className="absolute bottom-0 w-[62%] max-w-10 rounded-t-md border-[1.5px] border-b-0 border-dashed border-accent/50"
                        style={{ height: height(target) }}
                        aria-hidden="true"
                      />
                    )}
                    {point.revenue > 0 && (
                      <span
                        className={`relative w-[62%] max-w-10 rounded-t-md transition-colors ${
                          isSelected ? 'bg-accent' : 'bg-accent/35 group-hover:bg-accent/55'
                        }`}
                        style={{ height: `max(${height(point.revenue)}, 3px)` }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <ol className="ml-11 mt-2 flex text-[11px] text-text-muted" aria-hidden="true">
        {months.map((point, i) => {
          const label = parseMonth(point.month);
          return (
            <li
              key={point.month}
              className={`min-w-0 flex-1 text-center ${i === selected ? 'font-semibold text-accent' : ''}`}
            >
              {label.short}
              {/* Ghi năm dưới nhãn đầu tiên và mỗi tháng 1, trừ khi tháng 1 nằm sát nhãn đầu */}
              <span className="block h-3.5 text-[10px] font-normal text-text-muted">
                {(i === 0 || (label.month === 1 && i >= 2)) && label.year}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
