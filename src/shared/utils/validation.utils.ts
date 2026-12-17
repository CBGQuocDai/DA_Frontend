const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email: string) => EMAIL_PATTERN.test(email.trim());

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 100;

/** Quy tắc mật khẩu chung (đăng ký & đổi mật khẩu), khớp RegisterRequest và ChangePasswordRequest phía backend. */
export const PASSWORD_RULES: { label: string; test: (password: string) => boolean }[] = [
  {
    label: `Từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự`,
    test: (p) => p.length >= PASSWORD_MIN_LENGTH && p.length <= PASSWORD_MAX_LENGTH,
  },
  { label: 'Có chữ thường', test: (p) => /\p{Ll}/u.test(p) },
  { label: 'Có chữ hoa', test: (p) => /\p{Lu}/u.test(p) },
  { label: 'Có chữ số', test: (p) => /\d/.test(p) },
];

/** Trả về lỗi đầu tiên mật khẩu vi phạm, hoặc undefined nếu hợp lệ. */
export const getPasswordError = (password: string, fieldLabel = 'Mật khẩu') => {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH)
    return `${fieldLabel} phải từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự`;
  if (!/\p{Ll}/u.test(password) || !/\p{Lu}/u.test(password) || !/\d/.test(password))
    return `${fieldLabel} phải có chữ thường, chữ hoa và chữ số`;
  return undefined;
};
