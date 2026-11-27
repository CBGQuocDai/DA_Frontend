"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, User as UserIcon } from "lucide-react";
import { ROUTES } from "@/src/shared/constants";
import { useCustomerAuth } from "@/src/presentation/hooks/customer";
import { CustomerAvatar } from "@/src/presentation/components/customer/common/CustomerAvatar";

export const AccountMenu: React.FC = () => {
  const router = useRouter();
  const { user, logout, refreshProfile } = useCustomerAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Tự động đồng bộ profile mới nhất (avatar, họ tên) khi đã đăng nhập
  const userId = user?.id;
  useEffect(() => {
    if (userId) {
      refreshProfile();
    }
  }, [userId, refreshProfile]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const close = () => setIsOpen(false);

  const handleLogout = () => {
    logout();
    close();
    router.push(ROUTES.CUSTOMER.LOGIN);
  };

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href={ROUTES.CUSTOMER.REGISTER}
          className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-accent hover:bg-slate-100/80 transition-colors"
        >
          Đăng ký
        </Link>
        <Link
          href={ROUTES.CUSTOMER.LOGIN}
          className="inline-flex items-center px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm shadow-accent/25 transition-all"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label="Tài khoản"
        className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white py-1 pl-1 pr-2.5 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-rose-200 hover:bg-accent-light/50 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
      >
        <CustomerAvatar
          user={user}
          className="w-7 h-7 rounded-full border border-rose-500/40 text-xs"
        />
        <span className="hidden sm:inline max-w-[130px] truncate">
          {user.fullName || "Tài khoản"}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-accent" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200/90 rounded-xl shadow-xl shadow-slate-200/60 py-2 z-50 text-xs">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-3">
            <CustomerAvatar
              user={user}
              className="w-9 h-9 rounded-full border border-rose-500/50 shrink-0 text-sm"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900 truncate">
                {user.fullName || "Người dùng"}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {user.email}
              </p>
            </div>
          </div>
          <div className="py-1">
            <Link
              href={ROUTES.CUSTOMER.PROFILE}
              onClick={close}
              className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:text-accent hover:bg-accent-light transition-colors"
            >
              <UserIcon className="w-4 h-4 text-slate-400" />
              Hồ sơ cá nhân
            </Link>
          </div>
          <div className="pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left flex items-center gap-2 px-4 py-2 text-accent hover:text-accent-hover hover:bg-accent-light transition-colors font-medium"
            >
              <LogOut className="w-4 h-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
