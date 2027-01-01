import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const actions = vi.hoisted(() => ({
  acceptInvitationAction: vi.fn(async () => ({
    status: 'error' as const,
    message:
      'رمز عبور حساب موجود درست نیست؛ رمز همان حساب را وارد کنید یا از بازیابی رمز استفاده کنید',
  })),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('@/features/invitations/actions', () => actions);

import { AcceptInvitationClient } from './AcceptInvitationClient';

afterEach(() => cleanup());

it('برای حساب موجود رمز همان حساب خواسته می‌شود و خطای رمز فارسی است', async () => {
  render(
    <AcceptInvitationClient
      token="invite-token"
      initialInfo={{
        kind: 'valid',
        phoneMasked: '0912***6789',
        emailMasked: '',
        fullName: 'کاربر نمونه',
        hasPhone: true,
        hasEmail: false,
        expiresAt: '2027-01-08T00:00:00Z',
        existingAccount: true,
      }}
    />,
  );

  expect(screen.getByText(/رمز عبور حساب فعلی شما/)).toBeTruthy();
  expect(screen.getByText(/رمز تازه‌ای ساخته نمی‌شود/)).toBeTruthy();

  const passwords = screen.getAllByPlaceholderText(/حداقل ۸ کاراکتر|رمز عبور را دوباره/);
  fireEvent.change(passwords[0], { target: { value: 'wrong-password' } });
  fireEvent.change(passwords[1], { target: { value: 'wrong-password' } });
  fireEvent.click(screen.getByText('پذیرش دعوت'));

  expect(await screen.findByText(/رمز عبور حساب موجود درست نیست/)).toBeTruthy();
  expect(actions.acceptInvitationAction).toHaveBeenCalledWith({
    token: 'invite-token',
    password: 'wrong-password',
    full_name: 'کاربر نمونه',
  });
});
