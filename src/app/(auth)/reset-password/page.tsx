import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/layout';
import { ResetPasswordForm } from '@/features/auth/components';
import { isValidIranMobile } from '@/lib/utils';

export const metadata: Metadata = { title: 'تنظیم رمز جدید' };

type Props = {
  searchParams: Promise<{ phone?: string }>;
};

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { phone } = await searchParams;

  if (!phone || !isValidIranMobile(phone)) {
    redirect('/forgot-password');
  }

  return (
    <AuthShell title="تنظیم رمز جدید" subtitle="کد دریافتی را وارد کنید">
      <ResetPasswordForm phone={phone} />
    </AuthShell>
  );
}
