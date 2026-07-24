import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout';
import { RegisterForm } from '@/features/auth/components';

export const metadata: Metadata = { title: 'ثبت‌نام' };

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="ایجاد حساب"
      title="شروع کار با ریکار"
      subtitle="اطلاعات پایه را وارد کنید؛ در مرحله بعد شماره موبایل شما تایید می‌شود."
    >
      <RegisterForm />
    </AuthShell>
  );
}
