'use server';

import { getErrorMessage } from '@/lib/api';

type ContactResult = { status: 'success'; message: string } | { status: 'error'; message: string };

export async function submitContactAction(input: {
  name: string;
  email?: string;
  phone?: string;
  subject?: string;
  message: string;
}): Promise<ContactResult> {
  if (!input.name.trim() || !input.message.trim()) {
    return { status: 'error', message: 'نام و متن پیام الزامی است' };
  }
  if (!input.email?.trim() && !input.phone?.trim()) {
    return { status: 'error', message: 'ایمیل یا شماره تماس الزامی است' };
  }

  // Server actions اجرا می‌شوند روی sserver Node.js، بنابراین به NEXT_PUBLIC_ نیاز نیست
  // ولی برای سازگاری با موجود استفاده می‌کنیم.
  const apiURL =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_LOCAL_URL ||
    'http://localhost:8080/api/v1';

  try {
    const body = {
      name: input.name.trim(),
      email: input.email?.trim() || '',
      phone: input.phone?.trim() || '',
      subject: input.subject?.trim() || '',
      message: input.message.trim(),
    };

    const res = await fetch(`${apiURL}/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    let data: { success?: boolean; error?: { code?: string; message?: string }; message?: string } = {};
    try {
      data = await res.json();
    } catch {
      // ignore JSON parse error
    }

    if (!res.ok) {
      // در صورت 5xx، لاگ سرور برای debugging
      if (res.status >= 500) {
        console.error('[contact-us] backend error:', {
          status: res.status,
          apiURL,
          data,
        });
      }
      const msg =
        data?.error?.message ||
        data?.message ||
        `خطا در ارسال پیام (${res.status})`;
      return { status: 'error', message: msg };
    }
    return { status: 'success', message: 'پیام شما با موفقیت ارسال شد. به‌زودی با شما تماس می‌گیریم.' };
  } catch (e) {
    console.error('[contact-us] network error:', e);
    return { status: 'error', message: getErrorMessage(e) };
  }
}
