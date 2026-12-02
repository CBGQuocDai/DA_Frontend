/** Hai nhánh mở rộng của usecase "Xem thống kê" */
export type StatTab = 'overview' | 'bestsellers';

export const STAT_TABS: { id: StatTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan & doanh thu' },
  { id: 'bestsellers', label: 'Bán chạy theo kỳ' },
];
