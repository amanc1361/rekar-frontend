import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const actions = vi.hoisted(() => ({
  getShareAction: vi.fn(),
  createShareAction: vi.fn(),
  revokeShareAction: vi.fn(),
  sharePdfUrl: vi.fn(async () => 'https://example.test/share.pdf'),
}));

vi.mock('./actions', () => actions);
vi.mock('@/components/ui/ConfirmDialog', () => ({
  confirmAction: vi.fn(async () => true),
}));

import { ShareButton } from './ShareButton';
import { isShareExpired, shareExpiryText } from './expiry';

const baseShare = {
  id: 'share-1',
  token: 'token-1',
  created_at: '2027-01-01T00:00:00Z',
  view_count: 2,
  last_viewed_at: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  actions.sharePdfUrl.mockResolvedValue('https://example.test/share.pdf');
});

afterEach(() => cleanup());

async function openDialog() {
  render(
    <ShareButton tenantId="tenant-a" docType="sale" docId="doc-1" title="فاکتور فروش" />,
  );
  fireEvent.click(screen.getByText('اشتراک‌گذاری'));
}

it('تاریخ انقضای لینک فعال نمایش داده می‌شود', async () => {
  const expires = new Date(Date.now() + 7 * 24 * 3600_000).toISOString();
  actions.getShareAction.mockResolvedValue({
    status: 'success',
    data: { ...baseShare, expires_at: expires },
  });
  await openDialog();
  expect(await screen.findByText(/معتبر است و پس از آن خودکار از کار می‌افتد/)).toBeTruthy();
});

it('لینک منقضی‌شده به‌جای لینک فعال، امکان ساخت لینک تازه می‌دهد', async () => {
  actions.getShareAction.mockResolvedValue({
    status: 'success',
    data: { ...baseShare, expires_at: '2020-01-01T00:00:00Z' },
  });
  await openDialog();
  expect(await screen.findByText(/منقضی شده است و دیگر کار نمی‌کند/)).toBeTruthy();
  expect(screen.getByText('ساخت لینک تازه')).toBeTruthy();
  expect(screen.queryByLabelText('لینک اشتراک')).toBeNull();
});

it('نبود انقضا در پاسخ فعلی، صریح گفته می‌شود و رابط نمی‌شکند', async () => {
  actions.getShareAction.mockResolvedValue({ status: 'success', data: baseShare });
  await openDialog();
  expect(await screen.findByText(/تاریخ انقضای این لینک از سرور اعلام نشده است/)).toBeTruthy();
  expect(screen.getByLabelText('لینک اشتراک')).toBeTruthy();
});

it('منطق انقضا: پرچم expired و تاریخ گذشته منقضی‌اند، نبود تاریخ نه', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  expect(isShareExpired({ expires_at: null }, now)).toBe(false);
  expect(isShareExpired({ expires_at: '2027-01-02T00:00:00Z' }, now)).toBe(false);
  expect(isShareExpired({ expires_at: '2026-12-31T00:00:00Z' }, now)).toBe(true);
  expect(isShareExpired({ expired: true, expires_at: '2027-01-02T00:00:00Z' }, now)).toBe(true);
  expect(shareExpiryText({ expires_at: null }, now)).toContain('اعلام نشده است');
});
