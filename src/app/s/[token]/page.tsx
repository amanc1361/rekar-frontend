import { getPublicShareAction } from '@/features/docshare/actions';
import { SharedDocView } from '@/features/docshare/SharedDocView';

export const metadata = { title: 'مشاهده‌ی سند', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** صفحه‌ی عمومی سند برای مشتری (بدون ورود) */
export default async function SharedDocPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await getPublicShareAction(token);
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
  return <SharedDocView data={r.data} />;
}
