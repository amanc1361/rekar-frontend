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

  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
  try {
    const res = await fetch(`${apiURL}/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: input.name.trim(),
        email: input.email?.trim() || undefined,
        phone: input.phone?.trim() || undefined,
        subject: input.subject?.trim() || undefined,
        message: input.message.trim(),
      }),
    });
    if (!res.ok) {
      let msg = 'خطا در ارسال پیام';
      try {
        const data = await res.json();
        msg = data?.error?.message ?? data?.message ?? msg;
      } catch { /* ignore */ }
      return { status: 'error', message: msg };
    }
    return { status: 'success', message: 'پیام شما با موفقیت ارسال شد. به‌زودی با شما تماس می‌گیریم.' };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
