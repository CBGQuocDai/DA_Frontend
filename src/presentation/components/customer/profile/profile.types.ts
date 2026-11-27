export type ProfileTab = "profile" | "favorites" | "purchased" | "password";

export interface FavoriteBookItem {
  id: number;
  title: string;
  coverImage?: string;
  available: boolean;
}

export interface PurchasedBookItem {
  id: number;
  orderCode: string;
  title: string;
  author: string;
  coverImage?: string;
  purchaseDate: string;
  totalChapters: number;
}
