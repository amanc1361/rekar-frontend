'use client';

import { filenameFromDisposition } from '@/features/reports/downloadXlsx';

/**
 * دانلود احرازشده‌ی پیوست‌ها (تیکت، فروش قدیمی، دارایی ثابت).
 *
 * قرارداد بک‌اند: `download_url` (و فیلد قدیمی `file_url`/`url` با همان
 * مقدار) مسیر از ریشه‌ی دامنه شامل `/api/v1` است، مثل
 * `/api/v1/support/tickets/<id>/attachments/<attId>/download`.
 * این مسیر نباید با `<a href>` ساده باز شود (هدر Authorization و
 * X-Tenant-ID نمی‌رود و پاسخ attachment است) و base API هم نباید دوباره
 * به آن چسبانده شود. توکن در کوکی httpOnly است، پس مثل دانلود اکسل/بکاپ
 * درخواست از route handler خودِ فرانت (/api/attachments/download) می‌گذرد
 * که سمت سرور توکن و tenant را تزریق می‌کند؛ اینجا فقط fetch هم‌مبدأ و
 * ذخیره‌ی blob انجام می‌شود.
 */

export type AttachmentDownloadOptions = {
  /** شرکت پیوست؛ در حالت ادمین پلتفرم هم اگر معلوم است فرستاده می‌شود */
  tenantId?: string;
  /** true یعنی نشست ادمین پلتفرم (کوکی pa_token) به‌جای نشست کاربر شرکت */
  admin?: boolean;
};

/** مسیر بک‌اند بدون پیشوند /api/v1؛ ورودی نامعتبر خطای فارسی می‌دهد. */
export function attachmentBackendPath(downloadUrl: string): string {
  const raw = (downloadUrl ?? '').trim();
  if (
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw.includes('\\') ||
    raw.split('/').some((seg) => seg === '..' || seg.toLowerCase() === '%2e%2e')
  ) {
    throw new Error('آدرس پیوست نامعتبر است');
  }
  let pathname: string;
  try {
    pathname = new URL(raw, 'http://internal').pathname;
  } catch {
    throw new Error('آدرس پیوست نامعتبر است');
  }
  if (pathname.split('/').includes('..')) {
    throw new Error('آدرس پیوست نامعتبر است');
  }
  return pathname.startsWith('/api/v1/')
    ? pathname.slice('/api/v1'.length)
    : pathname;
}

function routeUrl(downloadUrl: string, options: AttachmentDownloadOptions): string {
  const qs = new URLSearchParams({ path: attachmentBackendPath(downloadUrl) });
  if (options.tenantId) qs.set('tenantId', options.tenantId);
  if (options.admin) qs.set('admin', '1');
  return `/api/attachments/download?${qs.toString()}`;
}

/** فایل پیوست را احرازشده می‌گیرد؛ برای پیش‌نمایش تصویر هم همین blob استفاده می‌شود. */
export async function fetchAttachmentBlob(
  downloadUrl: string,
  options: AttachmentDownloadOptions = {},
): Promise<{ blob: Blob; filename: string | null }> {
  let res: Response;
  try {
    res = await fetch(routeUrl(downloadUrl, options), {
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    throw new Error('دریافت پیوست ناموفق بود؛ اتصال را بررسی و دوباره تلاش کنید');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || `دریافت پیوست ناموفق بود (${res.status})`);
  }
  return {
    blob: await res.blob(),
    filename: filenameFromDisposition(res.headers.get('content-disposition')),
  };
}

/** پیوست را دانلود و با نام فایل خودش ذخیره می‌کند. */
export async function downloadAttachment(
  downloadUrl: string,
  fileName: string,
  options: AttachmentDownloadOptions = {},
): Promise<void> {
  const { blob, filename } = await fetchAttachmentBlob(downloadUrl, options);
  saveBlob(blob, filename ?? fileName);
}

export function saveBlob(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i;

export function isImageAttachment(contentType: string | undefined, fileName: string): boolean {
  if (contentType?.startsWith('image/')) return true;
  return IMAGE_EXT.test(fileName);
}
