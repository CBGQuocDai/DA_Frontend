import { apiClient, unwrap } from "../config/apiClient";
import { API_ENDPOINTS } from "@/src/shared/constants";
import type { AxiosRequestConfig } from "axios";
import type { Book } from "@/src/shared/types";

export const bookFavoriteService = {
  list: async (config?: AxiosRequestConfig): Promise<Book[]> => {
    const books = unwrap<Book[]>(
      await apiClient.get(API_ENDPOINTS.BOOK_FAVORITES.ROOT, config),
    );
    if (!Array.isArray(books))
      throw new Error("Invalid favorite books response");
    return books;
  },

  check: async (
    bookId: number,
    config?: AxiosRequestConfig,
  ): Promise<boolean> =>
    unwrap<boolean>(
      await apiClient.get(API_ENDPOINTS.BOOK_FAVORITES.CHECK(bookId), config),
    ),

  toggle: async (
    bookId: number,
    config?: AxiosRequestConfig,
  ): Promise<boolean> => {
    const result = unwrap<{ isFavorite: boolean }>(
      await apiClient.post(
        API_ENDPOINTS.BOOK_FAVORITES.TOGGLE(bookId),
        undefined,
        config,
      ),
    );
    return result.isFavorite;
  },
};
