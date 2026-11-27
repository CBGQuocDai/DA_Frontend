"use client";

import React, { useId, useState } from "react";
import { Search, X } from "lucide-react";

interface CatalogHeaderProps {
  title: string;
  description: string;
  searchAriaLabel: string;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  children?: React.ReactNode;
}

/** Header danh mục dùng chung (tiêu đề trái, ô tìm kiếm phải, tuỳ chọn tab lọc bên dưới). */
export const CatalogHeader: React.FC<CatalogHeaderProps> = ({
  title,
  description,
  searchAriaLabel,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  children,
}) => {
  const titleId = useId();
  const inputId = useId();
  const [draft, setDraft] = useState(searchValue);
  const query = onSearchChange ? searchValue : draft;
  const hasValue = Boolean(query || searchValue);

  const handleClear = () => {
    setDraft("");
    onSearchChange?.("");
    onSearchSubmit?.("");
  };

  return (
    <section aria-labelledby={titleId} className="pt-2">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1
            id={titleId}
            className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight"
          >
            {title}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
            {description}
          </p>
        </div>

        <form
          role="search"
          aria-label={searchAriaLabel}
          onSubmit={(event) => {
            event.preventDefault();
            onSearchSubmit?.(query.trim());
          }}
          className="flex items-center h-11 w-full md:w-80 lg:w-96 shrink-0 rounded-full border border-slate-200/90 bg-white px-4 shadow-xs transition-all hover:border-slate-300 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15"
        >
          {onSearchSubmit ? (
            <button
              type="submit"
              aria-label={searchAriaLabel}
              className="mr-2.5 shrink-0 text-slate-400 hover:text-accent transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <Search
              className="mr-2.5 h-4 w-4 shrink-0 text-slate-400"
              aria-hidden="true"
            />
          )}

          <label htmlFor={inputId} className="sr-only">
            {searchPlaceholder}
          </label>
          <input
            id={inputId}
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              const nextValue = event.target.value;
              setDraft(nextValue);
              onSearchChange?.(nextValue);
            }}
            placeholder={searchPlaceholder}
            className="min-w-0 flex-1 h-full bg-transparent pt-[2px] text-xs sm:text-[13px] leading-normal text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:appearance-none"
          />

          {hasValue && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Xóa từ khóa tìm kiếm"
              className="ml-1.5 flex items-center justify-center rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </form>
      </div>

      {children}
    </section>
  );
};
