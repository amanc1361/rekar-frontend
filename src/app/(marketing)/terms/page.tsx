import type { Metadata } from 'next';
import { TERMS_SECTIONS, TERMS_VERSION } from '@/constants/terms';
export const metadata: Metadata = {
  title: 'شرایط استفاده از ریکار',
  description: 'شرایط استفاده از نرم‌افزار حسابداری ریکار، حساب کاربری، داده‌ها، تعرفه، پشتیبانی و مسئولیت‌های کاربران.',
  alternates: { canonical: '/terms' },
  openGraph: {
    type: 'website', locale: 'fa_IR', url: 'https://rekar.ir/terms',
    title: 'شرایط استفاده از ریکار',
    description: 'شرایط استفاده از نرم‌افزار حسابداری ریکار، حساب کاربری، داده‌ها، تعرفه، پشتیبانی و مسئولیت‌های کاربران.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ریکار' }],
  },
};
export default function TermsPage() {
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-8 px-6 py-12 leading-8"><h1 className="text-3xl font-bold">قرارداد و شرایط استفاده از ریکار</h1><p>نسخه {TERMS_VERSION}</p>{TERMS_SECTIONS.map(([title, body]) => <section key={title}><h2 className="text-xl font-semibold">{title}</h2><p>{body}</p></section>)}</main>;
}
