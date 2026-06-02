import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout';
import { RegisterForm } from '@/features/auth/components';

export const metadata: Metadata = { title: 'ثبت‌نام' };

export default function RegisterPage() {
  return (
    <AuthShell title="ساخت حساب" subtitle="در چند ثانیه شروع کنید">
      <RegisterForm />
    </AuthShell>
  );
}
