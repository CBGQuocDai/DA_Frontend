"use client";

import { useState } from "react";
import { SearchX } from "lucide-react";
import { CustomerLayout } from "@/src/presentation/layouts";
import { CatalogHeader } from "@/src/presentation/components/customer/common/CatalogHeader";
import { AuthorCard } from "@/src/presentation/components/customer/authors/AuthorCard";
import { AuthorCardSkeleton } from "@/src/presentation/components/customer/authors/AuthorCardSkeleton";
import {
  Button,
  EmptyState,
  ErrorState,
  Pagination,
} from "@/src/presentation/components/common";
import { useAuthorList } from "@/src/presentation/hooks/customer/useAuthorList";

const PAGE_SIZE = 10;
const GRID_CLASS =
  "grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5";

export const CustomerAuthorsPage = () => {
  const [query, setQuery] = useState("");
  const {
    authors,
    total,
    totalPage,
    page,
    isLoading,
    error,
    goToPage,
    reload,
  } = useAuthorList(query, PAGE_SIZE);
  const keyword = query.trim();

  const handlePageChange = (nextPage: number) => {
    goToPage(nextPage);
    document
      .getElementById("authors-results")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <CustomerLayout>
      <div className="space-y-7 pb-16">
        <CatalogHeader
          title="Tác giả"
          description="Danh sách các tác giả tiêu biểu và toàn bộ tác phẩm sách nói chọn lọc."
          searchAriaLabel="Tìm tác giả"
          searchPlaceholder="Tìm kiếm theo tên tác giả..."
          searchValue={query}
          onSearchChange={setQuery}
        />

        <section
          id="authors-results"
          aria-labelledby="authors-results-title"
          aria-busy={isLoading}
          className="scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="min-w-0">
              <h2
                id="authors-results-title"
                className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight break-words"
              >
                {keyword ? "Kết quả tìm kiếm" : "Tất cả tác giả"}
              </h2>
              <p
                role="status"
                className="mt-1 text-xs leading-5 text-slate-500 break-words"
              >
                {isLoading
                  ? "Đang tải tác giả…"
                  : error
                    ? "Danh sách tác giả"
                    : `${total} tác giả`}
                {keyword ? ` · Kết quả cho “${keyword}”` : ""}
              </p>
            </div>
            {keyword && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="shrink-0 text-xs font-semibold text-accent hover:underline"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : isLoading ? (
            <div className={GRID_CLASS}>
              {Array.from({ length: PAGE_SIZE }, (_, index) => (
                <AuthorCardSkeleton key={index} />
              ))}
            </div>
          ) : authors.length > 0 ? (
            <div className={GRID_CLASS}>
              {authors.map((author) => (
                <AuthorCard key={author.id} author={author} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<SearchX className="h-8 w-8" />}
              title={keyword ? "Không tìm thấy tác giả" : "Chưa có tác giả"}
              description={
                keyword
                  ? "Thử tìm bằng tên khác hoặc bỏ dấu tiếng Việt."
                  : "Danh sách tác giả sẽ được cập nhật tại đây."
              }
              action={
                keyword ? (
                  <Button type="button" onClick={() => setQuery("")}>
                    Xem tất cả tác giả
                  </Button>
                ) : undefined
              }
            />
          )}

          {!isLoading && !error && totalPage > 1 && (
            <Pagination
              page={page}
              totalPage={totalPage}
              onPageChange={handlePageChange}
            />
          )}
        </section>
      </div>
    </CustomerLayout>
  );
};
