import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  clearDraftsForUser,
  draftStorageKey,
  listDrafts,
  useFormDraft,
} from './useFormDraft';

function Harness({ userId, initial = '' }: { userId: string; initial?: string }) {
  const [value, setValue] = useState(initial);
  useFormDraft({
    userId,
    tenantId: 'tenant-a',
    kind: 'journal-entry',
    value,
    onRestore: setValue,
    label: 'سند حسابداری جدید',
    href: '/tenants/tenant-a/accounting/journal/new',
  });
  return (
    <input
      aria-label="شرح سند"
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('پیش‌نویس به کاربر گره می‌خورد و کاربر بعدی روی همان دستگاه آن را نمی‌بیند', () => {
  const first = render(<Harness userId="user-a1" />);
  fireEvent.change(screen.getByLabelText('شرح سند'), { target: { value: 'سند محرمانه' } });
  act(() => vi.advanceTimersByTime(800));

  const key = draftStorageKey('user-a1', 'tenant-a', 'journal-entry');
  expect(localStorage.getItem(key)).toContain('سند محرمانه');
  expect(listDrafts('tenant-a', 'user-a1')).toHaveLength(1);
  expect(listDrafts('tenant-a', 'user-b1')).toHaveLength(0);
  first.unmount();

  // کاربر بعدی: نه بازیابی، نه نشان کار نیمه‌تمام
  const second = render(<Harness userId="user-b1" />);
  expect((screen.getByLabelText('شرح سند') as HTMLInputElement).value).toBe('');
  second.unmount();

  // خود کاربر: بازیابی می‌شود
  render(<Harness userId="user-a1" />);
  expect((screen.getByLabelText('شرح سند') as HTMLInputElement).value).toBe('سند محرمانه');
});

it('پیش‌نویس قدیمی بدون شناسه کاربر بازیابی نمی‌شود و پاک می‌شود', () => {
  const legacyKey = 'rekar:draft:v1:tenant-a:journal-entry:new';
  localStorage.setItem(
    legacyKey,
    JSON.stringify({ data: 'پیش‌نویس بی‌مالک', savedAt: Date.now() }),
  );
  localStorage.setItem(
    'rekar:draft-index:v1',
    JSON.stringify([
      {
        key: legacyKey,
        label: 'سند حسابداری جدید',
        href: '/tenants/tenant-a/accounting/journal/new',
        savedAt: Date.now(),
      },
    ]),
  );

  render(<Harness userId="user-a2" />);

  expect((screen.getByLabelText('شرح سند') as HTMLInputElement).value).toBe('');
  expect(localStorage.getItem(legacyKey)).toBeNull();
  expect(localStorage.getItem('rekar:draft-index:v1')).toBeNull();
  expect(listDrafts('tenant-a', 'user-a2')).toHaveLength(0);
});

it('رکوردی که مالکش کاربر دیگری است حتی زیر کلید این کاربر بازیابی نمی‌شود', () => {
  const key = draftStorageKey('user-a3', 'tenant-a', 'journal-entry');
  localStorage.setItem(
    key,
    JSON.stringify({
      data: 'سند کاربر دیگر',
      savedAt: Date.now(),
      userId: 'user-b3',
      tenantId: 'tenant-a',
    }),
  );
  localStorage.setItem(
    'rekar:draft-index:v2',
    JSON.stringify([
      {
        key,
        label: 'سند حسابداری جدید',
        href: '/tenants/tenant-a/accounting/journal/new',
        savedAt: Date.now(),
        userId: 'user-a3',
        tenantId: 'tenant-a',
      },
    ]),
  );

  render(<Harness userId="user-a3" />);

  expect((screen.getByLabelText('شرح سند') as HTMLInputElement).value).toBe('');
  expect(localStorage.getItem(key)).toBeNull();
});

it('خروج کاربر پیش‌نویس را پاک می‌کند و ذخیره‌ی در حال انتظار آن را برنمی‌گرداند', () => {
  render(<Harness userId="user-a4" />);
  fireEvent.change(screen.getByLabelText('شرح سند'), { target: { value: 'نیمه‌تمام' } });

  // خروج پیش از سررسیدن تایمر ذخیره‌ی خودکار
  act(() => clearDraftsForUser('user-a4'));
  act(() => vi.advanceTimersByTime(2000));

  const key = draftStorageKey('user-a4', 'tenant-a', 'journal-entry');
  expect(localStorage.getItem(key)).toBeNull();
  expect(listDrafts('tenant-a', 'user-a4')).toHaveLength(0);
});

it('خروج کاربر، پیش‌نویس ذخیره‌شده‌ی او را پاک می‌کند ولی پیش‌نویس کاربر دیگر را نه', () => {
  const a = render(<Harness userId="user-a5" />);
  fireEvent.change(screen.getByLabelText('شرح سند'), { target: { value: 'سند الف' } });
  act(() => vi.advanceTimersByTime(800));
  a.unmount();

  const b = render(<Harness userId="user-b5" />);
  fireEvent.change(screen.getByLabelText('شرح سند'), { target: { value: 'سند ب' } });
  act(() => vi.advanceTimersByTime(800));
  b.unmount();

  clearDraftsForUser('user-a5');

  expect(
    localStorage.getItem(draftStorageKey('user-a5', 'tenant-a', 'journal-entry')),
  ).toBeNull();
  expect(
    localStorage.getItem(draftStorageKey('user-b5', 'tenant-a', 'journal-entry')),
  ).toContain('سند ب');
  expect(listDrafts('tenant-a', 'user-b5')).toHaveLength(1);
});
