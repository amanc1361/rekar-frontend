import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout';
import { ForgotPasswordForm } from '@/features/auth/components';

export const metadata: Metadata = { title: 'فراموشی رمز عبور' };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="بازیابی رمز عبور" subtitle="رمز خود را با کد پیامکی بازیابی کنید">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
