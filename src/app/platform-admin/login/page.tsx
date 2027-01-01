import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAdminMeAction } from '@/features/platform-admin/actions';
import { Alert } from '@/components/ui';
import { AdminLoginForm } from './AdminLoginForm';

export const metadata: Metadata = { title: 'ورود مدیر پلتفرم' };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ password_changed?: string }> }) {
  const { password_changed } = await searchParams;
  // اعتبارسنجی واقعی توکن با backend (نه فقط وجود کوکی)
  // اگر فقط وجود کوکی را چک کنیم و توکن نامعتبر باشد،
  // حلقه‌ی بی‌نهایت login↔dashboard رخ می‌دهد
  const me = await getAdminMeAction();
  if (me.status === 'success') {
    redirect('/platform-admin/dashboard');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-secondary)] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">پنل مدیریت پلتفرم</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-2">
            این بخش مخصوص صاحب سامانه است
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-6 shadow-sm">
          {password_changed === '1' && (
            <div className="mb-4">
              <Alert variant="success">رمز عبور تغییر کرد و نشست قبلی باطل شد؛ با رمز جدید وارد شوید.</Alert>
            </div>
          )}
          <AdminLoginForm />
        </div>
      </div>
    </div>
  );
}
