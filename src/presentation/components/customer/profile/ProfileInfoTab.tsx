"use client";

import React, { useEffect, useRef, useState } from "react";
import type { User } from "@/src/shared/types";
import { CustomerAccountError } from "@/src/domain/customer/account";
import { useCustomerAuth } from "@/src/presentation/hooks/customer/useCustomerAuth";
import { Spinner, toast } from "@/src/presentation/components/common";
import { getApiErrorMessage } from "@/src/shared/utils/error.utils";
import {
  FormNotice,
  ProfileField,
  TabHeader,
  profileInputClass,
} from "./ProfileParts";

export const ProfileInfoTab: React.FC<{ user: User }> = ({ user }) => {
  const { updateProfile } = useCustomerAuth();
  const [draft, setDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);
  const active = useRef(false);
  const fullName = draft ?? user.fullName;
  const name = fullName.trim();
  const isDirty = name !== user.fullName.trim();
  const isEmpty = draft !== null && !name;

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving.current || !isDirty) return;
    if (!name) {
      setError("Họ tên không được để trống.");
      return;
    }
    saving.current = true;
    setIsSaving(true);
    setError(null);
    try {
      await updateProfile(name);
      if (!active.current) return;
      setDraft(null);
      toast.success("Đã cập nhật họ tên.");
    } catch (failure) {
      if (active.current)
        setError(
          failure instanceof CustomerAccountError
            ? failure.message
            : getApiErrorMessage(
                failure,
                "Không thể cập nhật họ tên. Vui lòng thử lại.",
              ),
        );
    } finally {
      saving.current = false;
      if (active.current) setIsSaving(false);
    }
  };

  const handleReset = () => {
    setDraft(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <TabHeader eyebrow="Tài khoản của tôi" title="Thông tin cá nhân" />

      <form
        onSubmit={handleSubmit}
        aria-busy={isSaving}
        className="w-full space-y-5"
      >
        {error && (
          <div role="alert">
            <FormNotice message={{ type: "error", text: error }} />
          </div>
        )}
        <div className="space-y-5">
          <ProfileField label="Email">
            <input
              type="email"
              value={user.email}
              readOnly
              autoComplete="email"
              className={`${profileInputClass} bg-slate-50 text-slate-600`}
            />
          </ProfileField>
          <ProfileField label="Họ và tên" required>
            <input
              type="text"
              value={fullName}
              onChange={(e) => {
                setDraft(e.target.value);
                setError(null);
              }}
              autoComplete="name"
              disabled={isSaving}
              aria-invalid={isEmpty || undefined}
              required
              placeholder="Nhập họ và tên"
              className={profileInputClass}
            />
            {isEmpty && (
              <p className="text-xs text-red-600">
                Họ tên không được để trống.
              </p>
            )}
          </ProfileField>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={isSaving || fullName === user.fullName}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSaving || !isDirty || !name}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving && <Spinner className="h-3.5 w-3.5" />}
            {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </div>
  );
};
