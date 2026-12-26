'use client';

import { TERMS_SECTIONS, TERMS_VERSION } from '@/constants/terms';

export function PurchaseAgreement({ accepted, onChange }: { accepted: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="mt-4 rounded-xl border border-[var(--border-primary)] p-3 text-sm">
      <h3 className="mb-2 font-semibold">قرارداد خرید و استفاده از ریکار</h3>
      <p className="mb-2 text-xs text-[var(--text-secondary)]">نسخه {TERMS_VERSION} · لطفاً مفاد قرارداد را پیش از پرداخت مطالعه کنید.</p>
      <div tabIndex={0} className="max-h-52 space-y-3 overflow-y-auto rounded-lg bg-[var(--bg-secondary)] p-3 leading-7" aria-label="متن قرارداد خرید">
        {TERMS_SECTIONS.map(([title, body]) => <section key={title}><h4 className="font-semibold">{title}</h4><p>{body}</p></section>)}
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2 leading-6">
        <input type="checkbox" checked={accepted} onChange={(event) => onChange(event.target.checked)} className="mt-1" />
        <span>مفاد قرارداد خرید و شرایط استفاده، به‌ویژه شرط حذف داده‌های شرکت غیرفعال پس از ۶ ماه غیرفعال بودن مداوم را خواندم و می‌پذیرم.</span>
      </label>
    </div>
  );
}
