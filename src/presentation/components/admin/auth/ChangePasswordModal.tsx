'use client';

import React, { useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Circle, Eye, EyeOff } from 'lucide-react';
import { Button, Modal, Spinner } from '@/src/presentation/components/common';
import { authService } from '@/src/infrastructure/api/services';
import { ADMIN_PASSWORD_MAX_LENGTH, ADMIN_PASSWORD_RULES, getAdminPasswordError, getApiErrorMessage } from '@/src/shared/utils';

type Field = 'current' | 'next' | 'confirm';
type Values = Record<Field, string>;
type Rule = { label: string; met: boolean };

const EMPTY: Values = { current: '', next: '', confirm: '' };

const FIELDS: { key: Field; label: string; autoComplete: string }[] = [
  { key: 'current', label: 'Mật khẩu hiện tại', autoComplete: 'current-password' },
  { key: 'next', label: 'Mật khẩu mới', autoComplete: 'new-password' },
  { key: 'confirm', label: 'Nhập lại mật khẩu mới', autoComplete: 'new-password' },
];

const newPasswordRules = ({ current, next }: Values): Rule[] => [
  ...ADMIN_PASSWORD_RULES.map(({ label, test }) => ({ label, met: test(next) })),
  { label: 'Khác mật khẩu hiện tại', met: next.length > 0 && next !== current },
];

const validate = (v: Values): Partial<Record<Field, string>> => {
  const errors: Partial<Record<Field, string>> = {};
  if (!v.current) errors.current = 'Nhập mật khẩu hiện tại';
  const ruleError = v.next ? getAdminPasswordError(v.next) : undefined;
  if (!v.next) errors.next = 'Nhập mật khẩu mới';
  else if (ruleError) errors.next = ruleError;
  else if (v.next === v.current) errors.next = 'Mật khẩu mới đang trùng mật khẩu hiện tại';
  if (!v.confirm) errors.confirm = 'Nhập lại mật khẩu mới để xác nhận';
  else if (v.confirm !== v.next) errors.confirm = 'Hai lần nhập mật khẩu mới chưa khớp';
  return errors;
};

/* ---------- Ô nhập mật khẩu ---------- */

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  autoComplete: string;
  rules?: Rule[];
  error?: string;
  disabled: boolean;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

const PasswordInput = ({ id, label, value, autoComplete, rules, error, disabled, autoFocus, onChange }: PasswordInputProps) => {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const describedBy =
    [error ? `${id}-error` : capsLock ? `${id}-caps` : null, rules ? `${id}-rules` : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-primary">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
          onBlur={() => setCapsLock(false)}
          autoComplete={autoComplete}
          maxLength={ADMIN_PASSWORD_MAX_LENGTH}
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          disabled={disabled}
          autoFocus={autoFocus}
          className={`h-11 w-full rounded-lg border bg-surface pl-3.5 pr-11 text-sm text-text-primary transition-colors placeholder:text-text-muted focus:outline-none focus:ring-2 disabled:opacity-60 ${
            error
              ? 'border-error focus:border-error focus:ring-error/20'
              : 'border-border hover:border-text-muted/60 focus:border-accent focus:ring-accent/20'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Ẩn ${label.toLowerCase()}` : `Hiện ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
          className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-text-muted transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-error">
          {error}
        </p>
      ) : capsLock ? (
        <p id={`${id}-caps`} className="mt-1.5 text-xs font-medium text-warning">
          Caps Lock đang bật
        </p>
      ) : null}
      {rules && (
        <ul id={`${id}-rules`} aria-label="Yêu cầu mật khẩu" className="mt-2 space-y-1">
          {rules.map(({ label: ruleLabel, met }) => (
            <li
              key={ruleLabel}
              className={`flex items-center gap-2 text-xs transition-colors ${met ? 'text-success' : 'text-text-muted'}`}
            >
              {met ? (
                <Check className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
              )}
              <span>{ruleLabel}</span>
              <span className="sr-only">{met ? '(đã đạt)' : '(chưa đạt)'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ---------- Modal đổi mật khẩu ---------- */

interface ChangePasswordModalProps {
  onClose: () => void;
}

/** Admin đang đăng nhập đổi mật khẩu; backend cũng từ chối khi mật khẩu hiện tại sai. */
export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ onClose }) => {
  const [values, setValues] = useState<Values>(EMPTY);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);

  const errors = validate(values);
  const shownErrors = submitAttempted ? errors : {};
  const { current, next } = values;

  const setField = (key: Field) => (value: string) => {
    setServerError(null);
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitAttempted(true);
    setServerError(null);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await authService.changePassword({ oldPassword: current, newPassword: next });
      setIsDone(true);
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Chưa đổi được mật khẩu. Kiểm tra kết nối rồi thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal title="Đổi mật khẩu" onClose={onClose}>
      {isDone ? (
        <div role="status" className="flex flex-col items-center px-4 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-light text-success">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-base font-semibold text-text-primary">Đã đổi mật khẩu</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-text-secondary">
            Phiên hiện tại vẫn giữ nguyên. Lần đăng nhập sau hãy dùng mật khẩu mới.
          </p>
          <Button type="button" onClick={onClose} className="mt-6 h-10 px-6" autoFocus>
            Đóng
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5">
            {serverError && (
              <div role="alert" className="flex items-start gap-2.5 rounded-lg bg-error-light px-3.5 py-3 text-sm text-error">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{serverError}</span>
              </div>
            )}
            {FIELDS.map(({ key, label, autoComplete }, index) => (
              <PasswordInput
                key={key}
                id={`admin-password-${key}`}
                label={label}
                value={values[key]}
                autoComplete={autoComplete}
                rules={key === 'next' ? newPasswordRules(values) : undefined}
                error={shownErrors[key]}
                disabled={isSubmitting}
                autoFocus={index === 0}
                onChange={setField(key)}
              />
            ))}
          </div>

          <div className="sticky -bottom-4 -mb-4 mt-6 flex justify-end gap-3 border-t border-border bg-surface py-4">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              <span>{isSubmitting ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}</span>
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
