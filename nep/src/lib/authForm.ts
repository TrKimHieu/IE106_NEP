// Form checks for the mock sign-up and password reset screens (no real accounts behind them).

export const PASSWORD_MIN = 6;
/** Shown as a hint on the reset screen; any 6 digits are accepted. */
export const DEMO_CODE = '123456';

const EMAIL = /^\S+@\S+\.\S+$/;

export function isEmail(s: string): boolean {
  return EMAIL.test(s.trim());
}

export function isCode(s: string): boolean {
  return /^\d{6}$/.test(s);
}

type Pw = { password: string; confirm: string };

export function resetErrors(f: Pw): Partial<Record<'password' | 'confirm', string>> {
  const e: Partial<Record<'password' | 'confirm', string>> = {};
  if (f.password.length < PASSWORD_MIN) e.password = `Mật khẩu từ ${PASSWORD_MIN} ký tự`;
  if (f.confirm !== f.password) e.confirm = 'Mật khẩu nhập lại chưa khớp';
  return e;
}

export function signupErrors(f: Pw & { name: string; email: string }): Partial<Record<'name' | 'email' | 'password' | 'confirm', string>> {
  return {
    ...(f.name.trim() ? {} : { name: 'Nhập tên của bạn' }),
    ...(isEmail(f.email) ? {} : { email: 'Email chưa đúng' }),
    ...resetErrors(f),
  };
}
