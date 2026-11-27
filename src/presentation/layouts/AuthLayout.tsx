"use client";

import React from "react";
import { CustomerHeader } from "@/src/presentation/components/customer/layout";

interface AuthLayoutProps {
  children: React.ReactNode;
}

/** Customer sign-in / sign-up shell: top bar plus a centered card. */
export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => (
  <div className="theme-customer min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
    <CustomerHeader />

    <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[440px] bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-200/50 p-7 sm:p-9">
        {children}
      </div>
    </main>
  </div>
);
