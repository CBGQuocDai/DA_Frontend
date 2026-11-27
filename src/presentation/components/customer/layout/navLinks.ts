import { ROUTES } from "@/src/shared/constants";

export const CUSTOMER_NAV_LINKS = [
  { label: "Trang chủ", href: ROUTES.CUSTOMER.HOME },
  { label: "Sách nói", href: ROUTES.CUSTOMER.BOOKS },
  { label: "Tác giả", href: ROUTES.CUSTOMER.AUTHORS },
] as const;
