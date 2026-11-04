import { getPublicShareAction, sharePdfUrl } from '@/features/docshare/actions';
import { SharedDocPdf, SharedDocView } from '@/features/docshare/SharedDocView';
import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';

export const metadata: Metadata = { title: 'مشاهده‌ی سند', robots: PRIVATE_ROBOTS };
export const dynamic = 'force-dynamic';

/** صفحه‌ی عمومی سند برای مشتری (بدون ورود) */
export default async function SharedDocPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ pdf?: string }> }) {
  const { token } = await params;
  // حالت PDF: صفحه‌ای که Chrome سرور به PDF تبدیل می‌کند (بازدید ثبت نمی‌شود)
  const pdf = (await searchParams).pdf === '1';
  const r = await getPublicShareAction(token, !pdf);
  if (r.status === 'error') {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-8 text-center">
          <h1 className="text-lg font-semibold">سند در دسترس نیست</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{r.message}</p>
          <p className="mt-1 text-xs text-[var(--text-tertiary)]">برای دریافت لینک جدید با فروشنده تماس بگیرید.</p>
        </div>
      </div>
    );
  }
  return pdf ? <SharedDocPdf data={r.data} /> : <SharedDocView data={r.data} pdfUrl={await sharePdfUrl(token)} />;
}
