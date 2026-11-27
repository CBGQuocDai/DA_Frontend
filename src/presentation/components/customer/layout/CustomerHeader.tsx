"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headphones, Menu, Search, X } from "lucide-react";
import { ROUTES } from "@/src/shared/constants";
import { AccountMenu } from "./AccountMenu";
import { HeaderSearch } from "./HeaderSearch";
import { CUSTOMER_NAV_LINKS } from "./navLinks";

const isNavLinkActive = (pathname: string, href: string) =>
  pathname === href ||
  (href !== ROUTES.CUSTOMER.HOME && pathname.startsWith(`${href}/`));

export const BrandLogo: React.FC = () => (
  <Link
    href={ROUTES.CUSTOMER.HOME}
    className="flex items-center gap-2.5 select-none flex-shrink-0 group"
  >
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white shadow-sm shadow-accent/30 transition-transform duration-200 group-hover:scale-105">
      <Headphones className="h-[18px] w-[18px]" />
    </span>
    <span className="text-xl font-black tracking-tight text-slate-900">
      Audio<span className="text-accent">Book</span>
    </span>
  </Link>
);

export const CustomerHeader: React.FC = () => {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_0_0_rgba(15,23,42,0.03)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8 shrink-0">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-1.5">
            {CUSTOMER_NAV_LINKS.map((item) => {
              const active = isNavLinkActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-sm transition-colors duration-200 ${
                    active
                      ? "bg-accent-light text-accent font-bold"
                      : "font-semibold text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex flex-1 justify-center px-2 lg:px-6">
          <HeaderSearch className="max-w-md" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsMobileSearchOpen((open) => !open);
              setIsMobileMenuOpen(false);
            }}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:text-accent hover:bg-accent-light transition-colors"
            aria-label="Tìm kiếm"
            aria-expanded={isMobileSearchOpen}
          >
            {isMobileSearchOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Search className="w-5 h-5" />
            )}
          </button>

          <AccountMenu />

          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen((open) => !open);
              setIsMobileSearchOpen(false);
            }}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:text-accent hover:bg-slate-100 transition-colors"
            aria-label="Menu"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {isMobileSearchOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-2.5">
          <HeaderSearch
            autoFocus
            onSubmitted={() => setIsMobileSearchOpen(false)}
          />
        </div>
      )}

      {isMobileMenuOpen && (
        <nav className="md:hidden bg-white border-t border-slate-100 px-4 py-3 space-y-1 shadow-lg">
          {CUSTOMER_NAV_LINKS.map((item) => {
            const active = isNavLinkActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block py-2 px-3 text-sm rounded-xl transition-colors ${
                  active
                    ? "bg-accent-light text-accent font-bold"
                    : "font-semibold text-slate-700 hover:text-accent hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
};
