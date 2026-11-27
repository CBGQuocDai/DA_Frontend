"use client";

import React, { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface AuthTextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const inputClass = (hasError: boolean, extra = "") =>
  `w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all focus:outline-none focus:ring-1 ${
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-400"
      : "border-slate-200 focus:border-accent focus:ring-accent"
  } ${extra}`;

const FieldShell: React.FC<{
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}> = ({ id, label, error, children }) => (
  <div>
    <label
      htmlFor={id}
      className="mb-1.5 block text-xs font-semibold text-slate-800"
    >
      {label}
    </label>
    {children}
    {error && <p className="mt-1 text-xs text-red-500 font-medium">{error}</p>}
  </div>
);

export const AuthTextField: React.FC<AuthTextFieldProps> = ({
  label,
  error,
  id,
  ...props
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell id={inputId} label={label} error={error}>
      <input id={inputId} className={inputClass(Boolean(error))} {...props} />
    </FieldShell>
  );
};

export const PasswordField: React.FC<Omit<AuthTextFieldProps, "type">> = ({
  label,
  error,
  id,
  ...props
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FieldShell id={inputId} label={label} error={error}>
      <div className="relative">
        <input
          id={inputId}
          type={isVisible ? "text" : "password"}
          className={inputClass(Boolean(error), "pr-10")}
          {...props}
        />
        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
          tabIndex={-1}
          aria-label={isVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        >
          {isVisible ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      </div>
    </FieldShell>
  );
};
