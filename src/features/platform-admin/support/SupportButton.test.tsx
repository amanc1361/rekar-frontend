import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const actions = vi.hoisted(() => ({
  startSupportAction: vi.fn(async () => undefined),
}));

vi.mock('./actions', () => actions);

import { SupportButton } from './SupportButton';

beforeEach(() => {
  vi.clearAllMocks();
  actions.startSupportAction.mockResolvedValue(undefined);
});

afterEach(() => cleanup());

async function openAndFill() {
  render(<SupportButton id="user-1" name="کاربر نمونه" />);
  fireEvent.click(screen.getByText('ورود پشتیبانی'));
  fireEvent.change(screen.getByLabelText(/دلیل ورود/), {
    target: { value: 'بررسی تیکت ۱۲۳' },
  });
}

it('حالت پیش‌فرض نشست پشتیبانی فقط‌خواندنی است', async () => {
  await openAndFill();
  const readOnly = screen.getByLabelText(/فقط‌خواندنی/) as HTMLInputElement;
  expect(readOnly.checked).toBe(true);

  fireEvent.click(screen.getByText('ورود فقط‌خواندنی'));
  await waitFor(() =>
    expect(actions.startSupportAction).toHaveBeenCalledWith(
      'user-1',
      'بررسی تیکت ۱۲۳',
      'read_only',
      '',
    ),
  );
});

it('حالت نوشتنی فقط با انتخاب آگاهانه ارسال می‌شود', async () => {
  await openAndFill();
  fireEvent.click(screen.getByLabelText(/نوشتنی/));
  fireEvent.change(screen.getByLabelText(/دلیل جداگانه/), {
    target: { value: 'اصلاح سند اشتباه کاربر' },
  });
  fireEvent.click(screen.getByText('ورود نوشتنی'));
  await waitFor(() =>
    expect(actions.startSupportAction).toHaveBeenCalledWith(
      'user-1',
      'بررسی تیکت ۱۲۳',
      'write',
      'اصلاح سند اشتباه کاربر',
    ),
  );
});
