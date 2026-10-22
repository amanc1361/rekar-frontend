import Link from 'next/link';

export const retailLink = 'inline-flex items-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white';
export const retailTable = 'w-full text-start text-sm [&_th]:whitespace-nowrap [&_th]:p-3 [&_th]:text-start [&_td]:p-3 [&_tr]:border-b [&_tr]:border-[var(--border-primary)]';
export const quantity = (value: string | number) => Number(value).toLocaleString('fa-IR', { maximumFractionDigits: 4 });

export function RetailSearch({ q, by, label }: { q: string; by?: string; label?: string }) {
  return <form className="mb-5 flex flex-wrap items-end gap-3" role="search">
    {by && <label className="space-y-1 text-sm"><span className="block">جست‌وجو در</span><select name="by" defaultValue={by} className="h-10 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3"><option value="name">نام کالا</option><option value="code">کد کالا</option><option value="barcode">بارکد</option></select></label>}
    <label className="space-y-1 text-sm"><span className="block">{label ?? (by ? 'عبارت جست‌وجو' : 'نام، کد یا موبایل مشتری')}</span><input name="q" defaultValue={q} maxLength={200} className="h-10 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3" /></label>
    <button type="submit" className={retailLink}>جست‌وجو</button>
  </form>;
}

export function RetailPagination({ base, page, total, query = {} }: { base: string; page: number; total: number; query?: Record<string, string> }) {
  const href = (value: number) => `${base}?${new URLSearchParams({ ...query, page: String(value) })}`;
  return <nav aria-label="صفحه‌بندی" className="mt-5 flex items-center gap-5 text-sm">
    {page > 1 && <Link href={href(page - 1)} className="underline">صفحه قبل</Link>}
    <span>صفحه {quantity(page)} — {quantity(total)} ردیف</span>
    {page * 25 < total && <Link href={href(page + 1)} className="underline">صفحه بعد</Link>}
  </nav>;
}
