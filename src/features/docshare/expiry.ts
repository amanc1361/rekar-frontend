import type { DocShare } from './actions';

/** آیا لینک اشتراک منقضی شده است؟ نبود expires_at یعنی سرور اعلام نکرده، نه انقضا. */
export function isShareExpired(
  share: Pick<DocShare, 'expires_at' | 'expired'>,
  now: number = Date.now(),
): boolean {
  if (share.expired) return true;
  if (!share.expires_at) return false;
  const at = Date.parse(share.expires_at);
  return !Number.isNaN(at) && at <= now;
}

/** متن فارسی اعتبار لینک برای نمایش کنار لینک اشتراک. */
export function shareExpiryText(
  share: Pick<DocShare, 'expires_at' | 'expired'>,
  now: number = Date.now(),
): string {
  if (isShareExpired(share, now)) {
    return share.expires_at
      ? `این لینک در ${new Date(share.expires_at).toLocaleString('fa-IR')} منقضی شده است و دیگر کار نمی‌کند.`
      : 'این لینک منقضی شده است و دیگر کار نمی‌کند.';
  }
  if (share.expires_at && !Number.isNaN(Date.parse(share.expires_at))) {
    return `این لینک تا ${new Date(share.expires_at).toLocaleString('fa-IR')} معتبر است و پس از آن خودکار از کار می‌افتد.`;
  }
  return 'تاریخ انقضای این لینک از سرور اعلام نشده است؛ اگر دیگر نباید دیده شود، لینک را باطل کنید.';
}
