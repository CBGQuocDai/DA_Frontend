'use client';

import { usePathname } from 'next/navigation';
import { bookService } from '@/src/infrastructure/api/services';
import { ROUTES } from '@/src/shared/constants';
import { useAdminEventConnection, useAdminEvents } from '@/src/presentation/hooks/admin';
import { notifyBookStatus, notifyChapterStatus } from '@/src/presentation/utils/admin';

// Event chỉ có id nên đọc sách để lấy tên; không đọc được thì toast vẫn hiện theo id
const findBook = (bookId: number) => bookService.getBookById(bookId).catch(() => undefined);

const Notifier = () => {
  useAdminEventConnection();
  useAdminEvents({
    onBookStatus: async ({ bookId, status }) => {
      notifyBookStatus(status, (await findBook(bookId))?.title, bookId);
    },
    onChapterStatus: async ({ bookId, chapterId, status }) => {
      const book = await findBook(bookId);
      const chapter = book?.chapters?.find((c) => c.id === chapterId);
      const chapterName = chapter?.title
        ? `chương “${chapter.title}”`
        : `chương ${chapter?.chapterOrder ?? `#${chapterId}`}`;
      notifyChapterStatus(status, book ? `${chapterName} (sách “${book.title}”)` : chapterName);
    },
  });
  return null;
};

/** Báo kết quả OCR và tạo audio ở mọi trang admin. Trang đăng nhập chưa có token nên không mở kết nối. */
export const AdminEventNotifier = () => (usePathname() === ROUTES.ADMIN.LOGIN ? null : <Notifier />);
