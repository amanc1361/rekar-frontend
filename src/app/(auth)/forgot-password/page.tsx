import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout';
import { ForgotPasswordForm } from '@/features/auth/components';

export const metadata: Metadata = { title: 'فراموشی رمز عبور' };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="بازیابی حساب"
      title="بازیابی رمز عبور"
      subtitle="ابتدا شماره موبایل حساب را وارد کنید تا کد بازیابی ارسال شود."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
