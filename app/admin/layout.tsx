import { AdminEventNotifier } from '@/src/presentation/components/admin/AdminEventNotifier';

/** Layout không bị gỡ khi chuyển giữa các trang admin nên là nơi giữ kết nối SSE dùng chung. */
export default function Layout({ children }: LayoutProps<'/admin'>) {
  return (
    <>
      <AdminEventNotifier />
      {children}
    </>
  );
}
