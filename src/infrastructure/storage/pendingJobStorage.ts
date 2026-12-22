import { storageJson } from '@/src/shared/utils/storage.utils';

/** Việc xử lý nền mà admin đang chờ kết quả; có `chapterId` là tạo audio, không có là OCR cả sách. */
export interface PendingJob {
  bookId: number;
  chapterId?: number;
  /** Tên hiển thị trong thông báo */
  name: string;
}

const KEY = 'da_admin_pending_jobs';

const isSame = (a: Omit<PendingJob, 'name'>, b: Omit<PendingJob, 'name'>) =>
  a.bookId === b.bookId && a.chapterId === b.chapterId;

/** Lưu ở localStorage để tải lại trang vẫn biết còn chờ việc gì. */
export const pendingJobStorage = {
  getAll: (): PendingJob[] => storageJson.get<PendingJob[]>(KEY) ?? [],

  add: (job: PendingJob) =>
    storageJson.set(KEY, [...pendingJobStorage.getAll().filter((item) => !isSame(item, job)), job]),

  /** Lấy ra và xóa khỏi danh sách; undefined nếu không có hoặc đã được báo rồi. */
  take: (target: Omit<PendingJob, 'name'>): PendingJob | undefined => {
    const jobs = pendingJobStorage.getAll();
    const found = jobs.find((item) => isSame(item, target));
    if (found) storageJson.set(KEY, jobs.filter((item) => item !== found));
    return found;
  },
};
