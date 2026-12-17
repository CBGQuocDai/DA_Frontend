"use client";

import React, { useState } from "react";
import { customerService } from "@/src/infrastructure/api/services";
import { getApiErrorMessage, getPasswordError } from "@/src/shared/utils";
import {
  FormNotice,
  ProfileField,
  SubmitButton,
  TabHeader,
  profileInputClass,
  type FormMessage,
} from "./ProfileParts";

const validate = (
  current: string,
  next: string,
  confirm: string,
): string | null => {
  if (!current || !next || !confirm)
    return "Vui lòng điền đầy đủ các trường mật khẩu.";
  if (next !== confirm)
    return "Mật khẩu mới và xác nhận mật khẩu không trùng khớp.";
  const passwordError = getPasswordError(next, "Mật khẩu mới");
  if (passwordError) return passwordError;
  return null;
};

export const ChangePasswordTab: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<FormMessage | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = validate(currentPassword, newPassword, confirmPassword);
    if (error) {
      setMessage({ type: "error", text: error });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);
    try {
      await customerService.changePassword({
        oldPassword: currentPassword,
        newPassword,
      });
      setMessage({ type: "success", text: "Đổi mật khẩu thành công!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setMessage({
        type: "error",
        text: getApiErrorMessage(
          err,
          "Đổi mật khẩu không thành công. Vui lòng thử lại!",
        ),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = [
    {
      label: "Mật khẩu hiện tại",
      value: currentPassword,
      onChange: setCurrentPassword,
      placeholder: "••••••••",
      autoComplete: "current-password",
    },
    {
      label: "Mật khẩu mới",
      value: newPassword,
      onChange: setNewPassword,
      placeholder: "8–100 ký tự, gồm chữ hoa, chữ thường, số",
      autoComplete: "new-password",
    },
    {
      label: "Xác nhận mật khẩu mới",
      value: confirmPassword,
      onChange: setConfirmPassword,
      placeholder: "Nhập lại mật khẩu mới",
      autoComplete: "new-password",
    },
  ];

  return (
    <div className="space-y-6">
      <TabHeader eyebrow="Bảo mật tài khoản" title="Đổi mật khẩu" />

      <form
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="w-full space-y-5"
      >
        {message && <FormNotice message={message} />}

        <div className="space-y-5">
          {fields.map((field) => (
            <ProfileField key={field.label} label={field.label} required>
              <input
                type="password"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                disabled={isSubmitting}
                required
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                className={profileInputClass}
              />
            </ProfileField>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <SubmitButton isLoading={isSubmitting} loadingText="Đang cập nhật...">
            Cập nhật mật khẩu
          </SubmitButton>
        </div>
      </form>
    </div>
  );
};
