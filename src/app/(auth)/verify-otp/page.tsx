import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/layout';
import { VerifyOTPForm } from '@/features/auth/components';
import { isValidIranMobile } from '@/lib/utils';

export const metadata: Metadata = { title: 'تایید موبایل' };

type Props = {
  searchParams: Promise<{ phone?: string; from?: string }>;
};

export default async function VerifyOTPPage({ searchParams }: Props) {
  const { phone, from } = await searchParams;

  if (!phone || !isValidIranMobile(phone)) {
    redirect('/register');
  }

  const changeNumberHref =
    from === 'login'
      ? '/login'
      : from === 'dashboard'
        ? '/dashboard'
        : '/register?changePhone=1';

  return (
    <AuthShell title="تایید شماره موبایل" subtitle="کد ۶ رقمی ارسال شده را وارد کنید">
      <VerifyOTPForm phone={phone} changeNumberHref={changeNumberHref} />
    </AuthShell>
  );
}
