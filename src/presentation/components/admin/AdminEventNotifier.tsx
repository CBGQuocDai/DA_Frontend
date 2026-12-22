'use client';

import { usePathname } from 'next/navigation';
import { bookService } from '@/src/infrastructure/api/services';
import { pendingJobStorage } from '@/src/infrastructure/storage/pendingJobStorage';
import { ROUTES } from '@/src/shared/constants';
import { useAdminEventConnection, useAdminEvents } from '@/src/presentation/hooks/admin';
import { chapterDisplayName, notifyBookStatus, notifyChapterStatus } from '@/src/presentation/utils/admin';

/**
 * Event phát lúc chưa có kết nối (tải lại trang, rớt mạng) không được gửi lại, nên mỗi lần mở được
 * kết nối thì đối chiếu các việc đang chờ với trạng thái thật và báo những việc đã xong.
 */
const checkPendingJobs = () => {
  const jobs = pendingJobStorage.getAll();
  new Set(jobs.map((job) => job.bookId)).forEach(async (bookId) => {
    try {
      const book = await bookService.getBookById(bookId);
      for (const job of jobs.filter((item) => item.bookId === bookId)) {
        if (job.chapterId === undefined) {
          if (book.status !== 'PROCESSING' && pendingJobStorage.take(job)) {
            notifyBookStatus(book.status, job.name, bookId);
          }
          continue;
        }
        const status = book.chapters?.find((chapter) => chapter.id === job.chapterId)?.status;
        // Chương đã bị xóa hoặc gộp thì bỏ khỏi danh sách chờ, không báo gì
        if (status !== 'PROCESSING_AUDIO' && pendingJobStorage.take(job) && status) {
          notifyChapterStatus(status, job.name);
        }
      }
    } catch (error) {
      console.error('Error checking pending jobs of book:', bookId, error);
    }
  });
};

// Việc không do trình duyệt này yêu cầu thì phải đọc sách để lấy tên; không đọc được thì báo theo id
const findBook = (bookId: number) => bookService.getBookById(bookId).catch(() => undefined);

const Notifier = () => {
  useAdminEventConnection();
  useAdminEvents({
    onOpen: checkPendingJobs,
    onBookStatus: async ({ bookId, status }) => {
      const name = pendingJobStorage.take({ bookId })?.name ?? (await findBook(bookId))?.title;
      notifyBookStatus(status, name, bookId);
    },
    onChapterStatus: async ({ bookId, chapterId, status }) => {
      const pending = pendingJobStorage.take({ bookId, chapterId });
      if (pending) {
        notifyChapterStatus(status, pending.name);
        return;
      }
      const book = await findBook(bookId);
      const chapter = book?.chapters?.find((item) => item.id === chapterId);
      notifyChapterStatus(status, chapter ? chapterDisplayName(chapter, book?.title) : `chương #${chapterId}`);
    },
  });
  return null;
};

/** Báo kết quả OCR và tạo audio ở mọi trang admin. Trang đăng nhập chưa có token nên không mở kết nối. */
export const AdminEventNotifier = () => (usePathname() === ROUTES.ADMIN.LOGIN ? null : <Notifier />);
