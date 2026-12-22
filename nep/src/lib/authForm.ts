// Form checks for the mock sign-up and password reset screens (no real accounts behind them).

export const PASSWORD_MIN = 6;
/** Shown as a hint on the reset screen; any 6 digits are accepted. */
export const SAMPLE_CODE = '123456';

const EMAIL = /^\S+@\S+\.\S+$/;

export function isEmail(s: string): boolean {
  return EMAIL.test(s.trim());
}

export function isCode(s: string): boolean {
  return /^\d{6}$/.test(s);
}

/** Empty and malformed are different mistakes, so they read differently. */
export function emailError(s: string): string | undefined {
  if (!s.trim()) return 'Bạn chưa nhập email';
  return isEmail(s) ? undefined : 'Email sai định dạng. Ví dụ đúng: ban@vidu.com';
}

export function passwordError(s: string): string | undefined {
  if (!s) return 'Bạn chưa nhập mật khẩu';
  return s.length < PASSWORD_MIN ? `Mật khẩu quá ngắn, còn thiếu ${PASSWORD_MIN - s.length} ký tự` : undefined;
}

type Pw = { password: string; confirm: string };

export function resetErrors(f: Pw): Partial<Record<'password' | 'confirm', string>> {
  const e: Partial<Record<'password' | 'confirm', string>> = {};
  const password = passwordError(f.password);
  if (password) e.password = password;
  if (!f.confirm) e.confirm = 'Bạn chưa nhập lại mật khẩu';
  else if (f.confirm !== f.password) e.confirm = 'Hai mật khẩu không khớp nhau';
  return e;
}

export function signupErrors(f: Pw & { name: string; email: string }): Partial<Record<'name' | 'email' | 'password' | 'confirm', string>> {
  const email = emailError(f.email);
  return {
    ...(f.name.trim() ? {} : { name: 'Bạn chưa nhập tên' }),
    ...(email ? { email } : {}),
    ...resetErrors(f),
  };
}
