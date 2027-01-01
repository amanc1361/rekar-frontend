'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAdminToken } from '../actions';
import { adminFetch } from '../api';
import { isSupportMode, type SupportMode } from './mode';

/** اعتبار نشست پشتیبانی: ۳۰ دقیقه؛ کوکی نباید بیشتر از خود نشست زنده بماند. */
const SUPPORT_MAX_AGE_SECONDS = 30 * 60;

type SupportSessionResponse = {
  token: string;
  session: {
    id: string;
    /** بک‌اند فاز ۲ باید حالت اعمال‌شده را برگرداند تا بنر آن را نشان دهد */
    mode?: SupportMode;
    /** اختیاری از بک‌اند (RFC3339) */
    expires_at?: string;
  };
};

function cookieMaxAge(expiresAt: string | undefined): number {
  if (!expiresAt) return SUPPORT_MAX_AGE_SECONDS;
  const at = Date.parse(expiresAt);
  if (Number.isNaN(at)) return SUPPORT_MAX_AGE_SECONDS;
  const seconds = Math.floor((at - Date.now()) / 1000);
  return Math.min(SUPPORT_MAX_AGE_SECONDS, Math.max(60, seconds));
}

export async function startSupportAction(
  userId: string,
  reason: string,
  mode: SupportMode = 'read_only',
  writeReason = '',
) {
  const token = await getAdminToken();
  if (!token) return { error: 'ابتدا وارد حساب ادمین شوید' };
  const c = await cookies();
  if (c.has('rekar_support')) return { error: 'ابتدا نشست پشتیبانی فعلی را پایان دهید' };
  const requestedMode: SupportMode = isSupportMode(mode) ? mode : 'read_only';
  try {
    const data = await adminFetch<SupportSessionResponse>(
      `/platform-admin/users/${encodeURIComponent(userId)}/support-session`,
      token,
      // قرارداد فاز ۲: بک‌اند mode را می‌پذیرد، پیش‌فرضش read_only است و
      // در حالت read_only هر درخواست نوشتنی را سمت سرور رد می‌کند.
      { method: 'POST', body: {
        reason,
        mode: requestedMode,
        // حالت نوشتنی دلیل جدا و صریح می‌خواهد (قرارداد بک‌اند فاز ۲)
        ...(requestedMode === 'write' ? { write_reason: writeReason } : {}),
      } },
    );
    const opts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: cookieMaxAge(data.session.expires_at),
    };
    c.set('rekar_support', data.token, opts);
    c.set('rekar_support_id', data.session.id, opts);
    // فقط حالتی که بک‌اند در پاسخ تأیید کرده در بنر ادعا می‌شود؛ اگر بک‌اند
    // قدیمی mode را نادیده بگیرد، بنر «نامعلوم» هشدار می‌دهد، نه فقط‌خواندنی.
    if (isSupportMode(data.session.mode)) {
      c.set('rekar_support_mode', data.session.mode, opts);
    } else {
      c.delete('rekar_support_mode');
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'ورود پشتیبانی ناموفق بود' };
  }
  redirect('/dashboard');
}

export async function stopSupportAction() {
  const c = await cookies();
  const id = c.get('rekar_support_id')?.value;
  const token = await getAdminToken();
  // Keep the cookie on failure so a failed revocation cannot silently resume another account.
  if (id && token) {
    await adminFetch(`/platform-admin/support-sessions/${encodeURIComponent(id)}`, token, {
      method: 'DELETE',
    });
  }
  c.delete('rekar_support');
  c.delete('rekar_support_id');
  c.delete('rekar_support_mode');
  redirect('/platform-admin/users');
}
