'use client';

import { useCallback } from 'react';
import { adminService, bookService, categoryService } from '@/src/infrastructure/api/services';
import type { BestsellerPeriod } from '@/src/shared/types';
import { toOffsetIsoString } from '@/src/shared/utils';
import { useAsyncData } from '../common';

/** Khoảng dài nhất của biểu đồ; khoảng ngắn hơn chỉ là một phần của nó nên đổi khoảng không tốn request. */
const STATISTICS_MONTHS = 12;

// Gửi kèm múi giờ của máy để tháng được chia theo giờ của người đang xem
const loadStatistics = () => adminService.getStatistics(STATISTICS_MONTHS, toOffsetIsoString(new Date()));

/** Số liệu tổng quan và doanh thu 12 tháng gần nhất. */
export const useStatistics = () => {
  const { data, ...rest } = useAsyncData(loadStatistics, { keepPrevious: true });
  return { statistics: data, ...rest };
};

/** Số sách trên mỗi trang của bảng xếp hạng. */
const BESTSELLER_PAGE_SIZE = 10;

/** Thể loại bán chạy trong kỳ, kèm tổng lượt mua của kỳ đó. */
export const useBestsellers = (period: BestsellerPeriod) => {
  const load = useCallback(async () => {
    const [categories, trend] = await Promise.all([
      categoryService.getBestsellers(period),
      adminService.getPurchaseTrend(period),
    ]);
    return { categories, trend };
  }, [period]);
  const { data, ...rest } = useAsyncData(load, { keepPrevious: true });
  return { bestsellers: data, ...rest };
};

/** Một trang bảng xếp hạng sách bán chạy; tải riêng để chuyển trang không phải tải lại tổng và thể loại. */
export const useBestsellerBooks = (period: BestsellerPeriod, page: number) => {
  const load = useCallback(() => bookService.getBestsellers(period, page, BESTSELLER_PAGE_SIZE), [period, page]);
  const { data, ...rest } = useAsyncData(load, { keepPrevious: true });
  return { books: data, ...rest };
};

export type Bestsellers = NonNullable<ReturnType<typeof useBestsellers>['bestsellers']>;
