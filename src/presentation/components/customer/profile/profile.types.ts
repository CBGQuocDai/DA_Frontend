export type ProfileTab = "profile" | "favorites" | "purchased" | "password";

export interface ProfileBookItem {
  id: number;
  title: string;
  coverImage?: string;
  available: boolean;
}

export type FavoriteBookItem = ProfileBookItem;
