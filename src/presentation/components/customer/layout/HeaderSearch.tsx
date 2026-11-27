"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { ROUTES } from "@/src/shared/constants";

interface HeaderSearchProps {
  className?: string;
  autoFocus?: boolean;
  onSubmitted?: () => void;
}

export const HeaderSearch: React.FC<HeaderSearchProps> = ({
  className = "",
  autoFocus = false,
  onSubmitted,
}) => {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const keyword = query.trim();
    if (!keyword) return;
    router.push(
      `${ROUTES.CUSTOMER.BOOKS}?search=${encodeURIComponent(keyword)}`,
    );
    onSubmitted?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex items-center w-full h-10 rounded-full border border-slate-200/90 bg-slate-100/75 px-3.5 transition-all hover:border-slate-300 hover:bg-slate-100 focus-within:border-accent focus-within:bg-white focus-within:ring-2 focus-within:ring-accent/15 ${className}`}
    >
      <Search className="w-4 h-4 text-slate-400 mr-2.5 flex-shrink-0" />
      <input
        autoFocus={autoFocus}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm kiếm"
        className="w-full h-full bg-transparent pt-[2px] text-xs sm:text-[13px] leading-normal text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          className="text-slate-400 hover:text-slate-600 p-0.5 ml-1 flex items-center justify-center"
          aria-label="Xóa từ khóa tìm kiếm"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </form>
  );
};
