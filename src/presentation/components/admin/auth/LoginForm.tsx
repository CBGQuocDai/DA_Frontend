'use client';

import { useState } from "react";
import { adminService } from "@/src/infrastructure/api/services";
import { getApiErrorMessage } from "@/src/shared/utils";
import { Button } from "@/src/presentation/components/common";

interface LoginFormProps {
    onSuccess?: () => void;
}

const INPUT_CLASS = "w-full bg-bg border rounded-lg px-3 py-2 text-sm focus:outline-none";

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    // Chỉ bắt buộc nhập; không kiểm tra định dạng để mọi sai sót khác đều nhận chung một thông báo
    const fieldErrors = {
        email: email.trim() ? undefined : "Nhập email",
        password: password ? undefined : "Nhập mật khẩu",
    };
    const shownErrors: Partial<typeof fieldErrors> = submitAttempted ? fieldErrors : {};

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitAttempted(true);
        setError("");
        if (fieldErrors.email || fieldErrors.password) return;

        setIsLoading(true);
        try {
            await adminService.login({ email: email.trim(), password });
            onSuccess?.();
        } catch (err) {
            setError(getApiErrorMessage(err, "Đăng nhập thất bại. Vui lòng thử lại."));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && (
                <div role="alert" className="text-error text-sm">{error}</div>
            )}
            <div>
                <label htmlFor="email" className="block text-sm font-medium text-text-primary mb-1.5">Email</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    autoComplete="username"
                    aria-invalid={Boolean(shownErrors.email)}
                    aria-describedby={shownErrors.email ? "email-error" : undefined}
                    className={`${INPUT_CLASS} ${shownErrors.email ? "border-error" : "border-border focus:border-accent"}`}
                />
                {shownErrors.email && <p id="email-error" className="mt-1.5 text-xs text-error">{shownErrors.email}</p>}
            </div>
            <div>
                <label htmlFor="password" className="block text-sm font-medium text-text-primary mb-1.5">Mật khẩu</label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu"
                    autoComplete="current-password"
                    aria-invalid={Boolean(shownErrors.password)}
                    aria-describedby={shownErrors.password ? "password-error" : undefined}
                    className={`${INPUT_CLASS} ${shownErrors.password ? "border-error" : "border-border focus:border-accent"}`}
                />
                {shownErrors.password && <p id="password-error" className="mt-1.5 text-xs text-error">{shownErrors.password}</p>}
            </div>
            <div>
                <Button type="submit" disabled={isLoading} className="w-full">
                    {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
                </Button>
            </div>
        </form>
    );
};
