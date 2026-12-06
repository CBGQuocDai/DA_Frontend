const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email: string) => EMAIL_PATTERN.test(email.trim());

export const MIN_PASSWORD_LENGTH = 6;

/** Quy tắc mật khẩu của quản trị viên, giống AdminChangePasswordRequest phía backend */
const ADMIN_PASSWORD_MIN_LENGTH = 8;
export const ADMIN_PASSWORD_MAX_LENGTH = 100;
/** Từng quy tắc của mật khẩu quản trị viên, để hiển thị dạng danh sách kèm trạng thái đạt/chưa đạt. */
export const ADMIN_PASSWORD_RULES: { label: string; test: (password: string) => boolean }[] = [
  {
    label: `Từ ${ADMIN_PASSWORD_MIN_LENGTH} đến ${ADMIN_PASSWORD_MAX_LENGTH} ký tự`,
    test: (p) => p.length >= ADMIN_PASSWORD_MIN_LENGTH && p.length <= ADMIN_PASSWORD_MAX_LENGTH,
  },
  { label: 'Có chữ thường', test: (p) => /\p{Ll}/u.test(p) },
  { label: 'Có chữ hoa', test: (p) => /\p{Lu}/u.test(p) },
  { label: 'Có chữ số', test: (p) => /\d/.test(p) },
];

/** Trả về lỗi đầu tiên mật khẩu quản trị viên vi phạm, hoặc undefined nếu hợp lệ. */
export const getAdminPasswordError = (password: string) => {
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH || password.length > ADMIN_PASSWORD_MAX_LENGTH)
    return `Mật khẩu mới cần từ ${ADMIN_PASSWORD_MIN_LENGTH} đến ${ADMIN_PASSWORD_MAX_LENGTH} ký tự`;
  if (!/\p{Ll}/u.test(password) || !/\p{Lu}/u.test(password) || !/\d/.test(password))
    return 'Mật khẩu mới phải có chữ thường, chữ hoa và chữ số';
  return undefined;
};
