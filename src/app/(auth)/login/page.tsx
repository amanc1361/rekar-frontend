import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, LockKeyhole, Monitor } from 'lucide-react';
import { Logo, ThemeToggle } from '@/components/layout';
import { LoginForm } from '@/features/auth/components';
import { Alert } from '@/components/ui';
import { SHELL_COPY } from '@/constants/app';
import styles from '@/components/marketing/PublicExperience.module.css';

export const metadata: Metadata = { title: 'ورود' };

type Props = {
  searchParams: Promise<{ reset?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;

  return (
    <div className={`${styles.experience} ${styles.loginPage}`}>
      <header className={`${styles.shell} ${styles.loginHeader}`}>
        <Logo size="md" />
        <div className={styles.loginHeaderTools}><Link href="/contact-us">تماس با ما</Link><ThemeToggle /></div>
      </header>
      <main className={styles.loginMain}>
        <section className={styles.loginPanel} aria-labelledby="login-title">
          <div className={styles.loginIdentity}>
            <LockKeyhole size={24} aria-hidden="true" />
            <p>حساب ریکار شما<span>دسترسی به شرکت‌ها و فضای کار مالی</span></p>
          </div>
          <div className={styles.loginBody}>
            <h1 id="login-title">ورود به حساب</h1>
            <p>شماره موبایل و رمز عبور حساب ریکار را وارد کنید.</p>
            {params.reset === 'success' && (
              <div className="mb-4">
                <Alert variant="success" title="رمز عبور با موفقیت تغییر کرد">
                  می‌توانید با رمز جدید وارد شوید
                </Alert>
              </div>
            )}
            <LoginForm />
          </div>
        </section>
        <div className={styles.loginContext}>
          <span><Monitor size={15} aria-hidden="true" />دسترسی از مرورگر</span>
          <span><Check size={15} aria-hidden="true" />شرکت‌ها و دسترسی‌های جداگانه</span>
        </div>
      </main>
      <footer className={styles.loginFooter}><Link href="/">{SHELL_COPY.home}</Link><span className="mx-3" aria-hidden="true">·</span>{SHELL_COPY.copyright}</footer>
    </div>
  );
}
