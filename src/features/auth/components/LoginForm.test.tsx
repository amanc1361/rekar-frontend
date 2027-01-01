import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const actions = vi.hoisted(() => ({
  loginAction: vi.fn(async () => ({
    ok: false,
    message: 'حساب شما به‌دلیل تلاش‌های ناموفق موقتاً قفل شده است؛ ۲ دقیقه دیگر دوباره تلاش کنید',
    data: { code: 'ACCOUNT_LOCKED', retryAfterSeconds: 120 },
  })),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('../actions', () => ({
  loginAction: actions.loginAction,
  initialFormState: { ok: false },
}));

import { LoginForm } from './LoginForm';

afterEach(() => cleanup());

it('قفل موقت ورود پیام فارسی و شمارش انتظار نشان می‌دهد و دکمه را می‌بندد', async () => {
  const { container } = render(<LoginForm />);
  const form = container.querySelector('form');
  expect(form).toBeTruthy();
  fireEvent.submit(form as HTMLFormElement);

  expect(await screen.findByText(/موقتاً قفل شده است/)).toBeTruthy();
  expect(await screen.findByText(/ورود موقتاً قفل است؛ ۲ دقیقه دیگر/)).toBeTruthy();
  const button = screen.getByRole('button', { name: /ورود موقتاً قفل است/ }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
});
