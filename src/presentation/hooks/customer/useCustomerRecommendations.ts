'use client';

import { useCallback } from 'react';
import { customerService } from '@/src/infrastructure/api/services';
import { getApiErrorCode, getApiErrorStatus } from '@/src/shared/utils';
import { useAsyncData } from '../common';
import { useCustomerAuth } from './useCustomerAuth';

const RECOMMENDATIONS_LIMIT = 10;

const isUnauthorized = (error: unknown) =>
  getApiErrorStatus(error) === 401 || getApiErrorCode(error) === 4010;

/** Gợi ý sách cá nhân hóa (GET /customer/recommendations) chỉ dành cho khách đã đăng nhập. */
export const useCustomerRecommendations = () => {
  const { user, isReady } = useCustomerAuth();
  const customerId = user?.id;

  const load = useCallback(async () => {
    if (!isReady || !customerId) return [];
    try {
      return await customerService.getRecommendations(RECOMMENDATIONS_LIMIT);
    } catch (error) {
      if (isUnauthorized(error)) return [];
      throw error;
    }
  }, [isReady, customerId]);

  const { data, error, isLoading, reload } = useAsyncData(load);

  return {
    books: data ?? [],
    isAuthenticated: isReady && Boolean(customerId),
    isLoading: Boolean(customerId) && (!isReady || isLoading),
    error: error ? 'Không thể tải gợi ý cho bạn. Vui lòng thử lại.' : null,
    reload,
  };
};
