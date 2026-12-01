"use client";

import React from "react";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { BrandLogo } from "./CustomerHeader";
import { CUSTOMER_NAV_LINKS } from "./navLinks";

const HOTLINE = "+(84) 0327 082 836";
const SUPPORT_EMAIL = "cskh@audiobook.vn";

const FooterHeading: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4">
    {children}
  </h3>
);

export const CustomerFooter: React.FC = () => (
  <footer className="mt-auto border-t border-slate-200/80 bg-white text-slate-500">
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-10">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
        <div className="md:col-span-5 space-y-3.5">
          <BrandLogo />
          <p className="max-w-md text-xs sm:text-[13px] leading-6 text-slate-500">
            Nền tảng sách nói trực tuyến với kho nội dung đa dạng, trình phát
            mượt mà và trợ lý AI hỗ trợ hỏi đáp theo từng chương sách.
          </p>
        </div>

        <div className="md:col-span-3">
          <FooterHeading>Khám phá</FooterHeading>
          <ul className="space-y-2.5 text-xs sm:text-[13px]">
            {CUSTOMER_NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-slate-600 hover:text-accent transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4">
          <FooterHeading>Hỗ trợ</FooterHeading>
          <ul className="space-y-3 text-xs sm:text-[13px]">
            <li>
              <a
                href={`tel:${HOTLINE.replace(/\s/g, "")}`}
                className="inline-flex items-center gap-2.5 text-slate-600 hover:text-accent transition-colors group"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-light text-accent">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>
                  Hotline:{" "}
                  <strong className="font-bold text-slate-900 group-hover:text-accent transition-colors">
                    {HOTLINE}
                  </strong>
                </span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-2.5 text-slate-600 hover:text-accent transition-colors group"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 group-hover:bg-accent-light group-hover:text-accent transition-colors">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>{SUPPORT_EMAIL}</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </footer>
);
