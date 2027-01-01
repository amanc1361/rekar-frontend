import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('../actions', () => ({
  registerAction: vi.fn(async () => ({ ok: false })),
  initialFormState: { ok: false },
}));

import { RegisterForm } from './RegisterForm';

beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState(null, '', '/register');
});

afterEach(() => cleanup());

it('رمز پیش‌نویس قدیمی ثبت‌نام از ذخیره مرورگر پاک و برگردانده نمی‌شود', () => {
  sessionStorage.setItem(
    'rekar:register-draft',
    JSON.stringify({ full_name: 'کاربر نمونه', email: 'a@example.test', password: 'secret-pass' }),
  );
  render(<RegisterForm />);

  const stored = sessionStorage.getItem('rekar:register-draft') ?? '';
  expect(stored).not.toContain('secret-pass');
  expect(stored).not.toContain('password');
  expect((screen.getByLabelText(/رمز عبور/) as HTMLInputElement).value).toBe('');
});

it('تغییر شماره نام و ایمیل را برمی‌گرداند ولی رمز را نه', () => {
  window.history.replaceState(null, '', '/register?changePhone=1');
  sessionStorage.setItem(
    'rekar:register-draft',
    JSON.stringify({ full_name: 'کاربر نمونه', email: 'a@example.test', password: 'secret-pass' }),
  );
  render(<RegisterForm />);

  expect((screen.getByLabelText(/نام و نام خانوادگی/) as HTMLInputElement).value).toBe(
    'کاربر نمونه',
  );
  expect((screen.getByLabelText(/رمز عبور/) as HTMLInputElement).value).toBe('');
  expect(sessionStorage.getItem('rekar:register-draft')).toBeNull();
});
