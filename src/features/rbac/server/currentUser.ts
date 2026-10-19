import 'server-only';
import { getAccessToken } from '@/lib/auth/cookies';

/** شناسه‌ی کاربر جاری از توکن (فقط برای پنهان کردن دکمه‌ها؛ بک‌اند خودش قاعده‌ها را اجرا می‌کند) */
export async function currentUserId(): Promise<string | null> {
  const token = await getAccessToken();
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return (json.uid ?? json.user_id ?? json.sub ?? null) as string | null;
  } catch {
    return null;
  }
}
