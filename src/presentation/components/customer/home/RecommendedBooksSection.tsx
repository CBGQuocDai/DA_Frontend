"use client";

import React from "react";
import { useCustomerRecommendations } from "@/src/presentation/hooks/customer";
import { BookShelf } from "../book";
import { ErrorState } from "@/src/presentation/components/common";
import { ROUTES } from "@/src/shared/constants";

const TITLE = "Gợi ý cho bạn";

export const RecommendedBooksSection: React.FC = () => {
  const { books, isAuthenticated, isLoading, error, reload } =
    useCustomerRecommendations();

  if (!isAuthenticated) return null;
  if (!isLoading && !error && books.length === 0) return null;

  if (error) {
    return (
      <section aria-label={TITLE} role="alert">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-5">
          {TITLE}
        </h2>
        <ErrorState message={error} onRetry={reload} />
      </section>
    );
  }

  return (
    <div>
      <BookShelf
        title={TITLE}
        books={books}
        isLoading={isLoading}
        viewAllHref={ROUTES.CUSTOMER.BOOKS}
      />
    </div>
  );
};
