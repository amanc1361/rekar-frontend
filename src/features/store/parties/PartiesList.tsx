'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { FileSpreadsheet, Plus, Search } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { listPartiesAction } from './actions';
import type { Party, PartyType } from './types';
import { PARTY_TYPE_LABEL, PARTY_TYPES } from './types';

const PER_PAGE = 50;
const fa = (n: number) => n.toLocaleString('fa-IR');

/** فهرست طرف حساب‌ها: فیلتر نوع، جست‌وجو (نام، کد، موبایل، تلفن، ایمیل، کد ملی، کد اقتصادی)، صفحه‌بندی سمت سرور */
export function PartiesList({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const [type, setType] = useState<PartyType | ''>('');
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Party[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/store/parties`;

  useEffect(() => { const t = setTimeout(() => { setDebounced(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    start(async () => {
      const r = await listPartiesAction(tenantId, { type, q: debounced, page, perPage: PER_PAGE });
      if (r.status === 'error') return setError(r.message);
      setError(null);
      setRows(r.data.items);
      setTotal(r.data.total);
    });
  }, [tenantId, type, debounced, page]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[16rem] flex-1">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm"
            placeholder="جست‌وجوی نام، کد، موبایل، تلفن، ایمیل، کد ملی یا کد اقتصادی" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="inline-flex gap-1 rounded-md bg-[var(--bg-secondary)] p-1" role="tablist" aria-label="نوع طرف حساب">
          {(['', ...PARTY_TYPES] as (PartyType | '')[]).map((t) => (
            <button key={t || 'all'} type="button" role="tab" aria-selected={type === t} onClick={() => { setType(t); setPage(1); }}
              className={`h-8 rounded px-3 text-xs ${type === t ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
              {t ? PARTY_TYPE_LABEL[t] : 'همه'}
            </button>
          ))}
        </div>
        <Link href={`${base}/import`}><Button type="button" variant="secondary" iconStart={<FileSpreadsheet size={15} />}>ورود مشتریان از اکسل</Button></Link>
        <Link href={`${base}/new`}><Button type="button" variant="primary" iconStart={<Plus size={15} />}>طرف حساب جدید</Button></Link>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)]">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
            <tr>{['کد', 'نام / عنوان', 'نوع طرف حساب', 'موبایل', 'تلفن', 'شهر', 'وضعیت'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className={pending ? 'opacity-60' : ''}>
            {rows.length === 0 && !pending && <tr><td colSpan={7} className="px-3 py-10 text-center text-[var(--text-tertiary)]">طرف حسابی یافت نشد</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} onClick={() => router.push(`${base}/${p.id}`)} className="cursor-pointer border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/60">
                <td className="px-3 py-2 font-mono text-xs" dir="ltr">{p.code}</td>
                <td className="px-3 py-2 font-medium">{p.name}</td>
                <td className="px-3 py-2">{PARTY_TYPE_LABEL[p.party_type]}</td>
                <td className="px-3 py-2" dir="ltr">{p.mobile || '—'}</td>
                <td className="px-3 py-2" dir="ltr">{p.phone || '—'}</td>
                <td className="px-3 py-2">{p.city_name || '—'}</td>
                <td className="px-3 py-2">{p.is_active ? 'فعال' : <span className="text-[var(--text-tertiary)]">غیرفعال</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button type="button" variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>قبلی</Button>
          <span>{fa(page)} از {fa(pages)} ({fa(total)} طرف حساب)</span>
          <Button type="button" variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>بعدی</Button>
        </div>
      )}
    </div>
  );
}
