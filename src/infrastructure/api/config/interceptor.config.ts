import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { ROUTES, STORAGE_KEYS } from '@/src/shared/constants';
import { storageString } from '@/src/shared/utils';

const MAX_GET_RETRIES = 2;
const RETRY_DELAY_MS = 800;
const RETRYABLE_STATUS = new Set([408, 429, 502, 503, 504]);

type RetryableConfig = InternalAxiosRequestConfig & { __retryCount?: number };

/**
 * Chỉ tự gửi lại request đọc (GET/HEAD) khi lỗi tạm thời: hết thời gian chờ, mất kết nối hoặc
 * backend quá tải. Request ghi (POST/PUT/DELETE) không gửi lại vì có thể đã được xử lý ở server.
 */
const shouldRetry = (error: AxiosError): boolean => {
  const config = error.config as RetryableConfig | undefined;
  if (!config || axios.isCancel(error) || error.code === AxiosError.ERR_CANCELED) return false;
  const method = (config.method ?? 'get').toLowerCase();
  if (method !== 'get' && method !== 'head') return false;
  if ((config.__retryCount ?? 0) >= MAX_GET_RETRIES) return false;
  const status = error.response?.status;
  if (status === undefined) return true; // timeout / Network Error
  return RETRYABLE_STATUS.has(status);
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getAccessToken = (): string | null => storageString.get(STORAGE_KEYS.ACCESS_TOKEN);

/**
 * Trang admin không dùng được khi chưa đăng nhập nên đưa về trang login thay vì để mở và
 * tiếp tục gửi request ẩn danh. Trang login tự xử lý lỗi 401 (sai mật khẩu); trang khách hàng
 * vẫn xem được khi chưa đăng nhập. Điều hướng cả trang để cảnh báo beforeunload của trình soạn
 * chương kịp giữ lại nội dung chưa lưu.
 */
const redirectAdminToLogin = (): void => {
  if (typeof window === 'undefined') return;
  const { pathname } = window.location;
  if (pathname.startsWith('/admin') && pathname !== ROUTES.ADMIN.LOGIN) {
    window.location.assign(ROUTES.ADMIN.LOGIN);
  }
};

/** Gắn interceptor xác thực cho axios instance. */
export const setupInterceptors = (axiosInstance: AxiosInstance): AxiosInstance => {
  // Request: tự đính kèm Bearer token, trừ khi request đã tự đặt header Authorization
  axiosInstance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  // Response: 401 nghĩa là token hết hạn hoặc đã bị thu hồi nên xóa phiên ở client
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      if (shouldRetry(error)) {
        const config = error.config as RetryableConfig;
        config.__retryCount = (config.__retryCount ?? 0) + 1;
        await wait(RETRY_DELAY_MS * config.__retryCount);
        return axiosInstance.request(config);
      }
      if (error.response?.status === 401) {
        const token = getAccessToken();
        // 401 của phiên cũ (vd: request đăng xuất về muộn) không được xóa phiên vừa đăng nhập lại
        if (!token || error.config?.headers?.Authorization === `Bearer ${token}`) {
          storageString.remove(STORAGE_KEYS.ACCESS_TOKEN);
          redirectAdminToLogin();
        }
      }
      return Promise.reject(error);
    }
  );

  return axiosInstance;
};
