'use client';

import { useEffect, useRef } from 'react';
import { connectAdminEvents, type AdminEventHandlers } from '@/src/infrastructure/api/sse/adminEvents';

// Các trang đang nghe event; dùng chung một kết nối do `useAdminEventConnection` giữ
const listeners = new Set<AdminEventHandlers>();

/**
 * Giữ kết nối SSE duy nhất của khu vực admin và phát event tới các trang đang nghe.
 * Chỉ gọi ở layout `/admin` để kết nối không bị ngắt (và mất event) khi chuyển trang.
 */
export const useAdminEventConnection = () => {
  useEffect(
    () =>
      connectAdminEvents({
        onBookStatus: (event) => listeners.forEach((listener) => listener.onBookStatus?.(event)),
        onChapterStatus: (event) => listeners.forEach((listener) => listener.onChapterStatus?.(event)),
        onOpen: () => listeners.forEach((listener) => listener.onOpen?.()),
        onReconnect: () => listeners.forEach((listener) => listener.onReconnect?.()),
      }),
    []
  );
};

/** Nghe event SSE của admin trong suốt vòng đời component và chuyển tới handler mới nhất. */
export const useAdminEvents = (handlers: AdminEventHandlers) => {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const listener: AdminEventHandlers = {
      onBookStatus: (event) => latest.current.onBookStatus?.(event),
      onChapterStatus: (event) => latest.current.onChapterStatus?.(event),
      onOpen: () => latest.current.onOpen?.(),
      onReconnect: () => latest.current.onReconnect?.(),
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
};
