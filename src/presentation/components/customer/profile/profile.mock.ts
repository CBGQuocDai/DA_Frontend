import type { PurchasedBookItem } from "./profile.types";

// Dữ liệu mẫu của tab sách đã mua; sách yêu thích lấy từ API.

export const MOCK_PURCHASED: PurchasedBookItem[] = [
  {
    id: 35,
    orderCode: "ORD2026102401",
    title: "Đắc nhân tâm",
    author: "Dale Carnegie",
    purchaseDate: "24/10/2026",
    totalChapters: 12,
    coverImage: "https://storage.googleapis.com/do_an/books/35/cover/cover.jpg",
  },
  {
    id: 36,
    orderCode: "ORD2026102008",
    title: "Nghĩ giàu & Làm giàu",
    author: "Napoleon Hill",
    purchaseDate: "20/10/2026",
    totalChapters: 15,
    coverImage: "https://storage.googleapis.com/do_an/books/36/cover/cover.jpg",
  },
];
