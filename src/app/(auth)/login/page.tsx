import type { Metadata } from 'next';
import { AuthShell } from '@/components/layout';
import { LoginForm } from '@/features/auth/components';
import { Alert } from '@/components/ui';

export const metadata: Metadata = { title: 'ورود' };

type Props = {
  searchParams: Promise<{ reset?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;

  return (
    <AuthShell
      eyebrow="ورود امن"
      title="ورود به حساب"
      subtitle="شماره موبایل و رمز عبور حساب ریکار را وارد کنید."
    >
      {params.reset === 'success' && (
        <div className="mb-4">
          <Alert variant="success" title="رمز عبور با موفقیت تغییر کرد">
            می‌توانید با رمز جدید وارد شوید
          </Alert>
        </div>
      )}
      <LoginForm />
    </AuthShell>
  );
}
