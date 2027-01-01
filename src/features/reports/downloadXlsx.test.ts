import { afterEach, expect, it, vi } from 'vitest';
import { downloadReportXlsx, filenameFromDisposition } from './downloadXlsx';

afterEach(() => vi.unstubAllGlobals());

it('نام فایل فارسی از Content-Disposition خوانده می‌شود', () => {
  expect(
    filenameFromDisposition("attachment; filename*=UTF-8''%DA%AF%D8%B2%D8%A7%D8%B1%D8%B4.xlsx"),
  ).toBe('گزارش.xlsx');
  expect(filenameFromDisposition('attachment; filename="report.xlsx"')).toBe('report.xlsx');
  expect(filenameFromDisposition(null)).toBeNull();
});

it('دانلود از route احرازشده‌ی فرانت با tenantId انجام و فایل ذخیره می‌شود', async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response('xlsx', {
      headers: { 'Content-Disposition': 'attachment; filename="aging.xlsx"' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  const createObjectURL = vi.fn(() => 'blob:fake');
  const revokeObjectURL = vi.fn();
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => undefined);

  await downloadReportXlsx('/api/v1/accounting/reports/aging?format=xlsx', 'tenant-1');

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toContain('/api/reports/xlsx?tenantId=tenant-1&path=');
  expect(decodeURIComponent(url.split('path=')[1])).toBe('/accounting/reports/aging?format=xlsx');
  expect(init).toEqual({ credentials: 'same-origin' });
  expect(click).toHaveBeenCalledTimes(1);
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  click.mockRestore();
});

it('خطای سرور با پیام فارسی پرتاب می‌شود', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'دسترسی ندارید' }), { status: 403 }),
    ),
  );
  await expect(
    downloadReportXlsx('/api/v1/accounting/reports/aging?format=xlsx', 'tenant-1'),
  ).rejects.toThrow('دسترسی ندارید');
});
