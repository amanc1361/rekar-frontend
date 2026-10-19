'use client';

import Link from 'next/link';
import { FileClock, ShoppingBag, ShoppingCart, Undo2 } from 'lucide-react';
import { formatNumber } from '@/lib/utils/format';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Period, StoreDashboard as Data } from './actions';

const card = 'rounded-xl border border-[var(--border-primary)] p-4';

function Stat({ icon, title, p, kind }: { icon: React.ReactNode; title: string; p?: Period; kind: 'sale' | 'purchase' }) {
  if (!p) return null;
  return (
    <div className={card}>
      <div className="mb-2 flex items-center gap-2 text-sm text-[var(--text-secondary)]">{icon}{title}</div>
      <div className="text-2xl font-bold tabular-nums">{formatNumber(p.total)}</div>
      <div className="mt-1 flex justify-between text-xs text-[var(--text-tertiary)]">
        <span>{p.count.toLocaleString('fa-IR')} فاکتور</span>
        {Number(p.returns) > 0 && <span className="flex items-center gap-1"><Undo2 size={11} />برگشت {kind === 'sale' ? 'از فروش' : 'از خرید'}: {formatNumber(p.returns)}</span>}
      </div>
    </div>
  );
}

/** پیشخوان فروشگاه: فروش و خرید امروز و ماه جاری، پیش‌فاکتورهای باز، پرفروش‌ها، آخرین فاکتورها */
export function StoreDashboard({ tenantId, data }: { tenantId: string; data: Data }) {
  const base = `/tenants/${tenantId}/store/invoices`;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<ShoppingBag size={15} />} title="فروش امروز" p={data.today.sale} kind="sale" />
        <Stat icon={<ShoppingBag size={15} />} title="فروش این ماه" p={data.month.sale} kind="sale" />
        <Stat icon={<ShoppingCart size={15} />} title="خرید امروز" p={data.today.purchase} kind="purchase" />
        <Stat icon={<ShoppingCart size={15} />} title="خرید این ماه" p={data.month.purchase} kind="purchase" />
      </div>
      {data.today.sale && (
        <Link href={`${base}?tab=proforma`} className={`${card} flex items-center gap-3 hover:bg-[var(--bg-secondary)]`}>
          <FileClock size={18} className="text-[var(--text-tertiary)]" />
          <span>پیش‌فاکتورهای معتبرِ تبدیل‌نشده: <b>{data.open_proformas.toLocaleString('fa-IR')}</b></span>
        </Link>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        {[{ title: 'پرفروش‌ترین کالا/خدمت این ماه', rows: data.top_items }, { title: 'بیشترین خرید مشتریان این ماه', rows: data.top_parties }].map((b) => (
          <section key={b.title} className={card}>
            <h3 className="mb-2 text-sm font-semibold">{b.title}</h3>
            {b.rows.length === 0 ? <p className="text-xs text-[var(--text-tertiary)]">موردی نیست</p> : b.rows.map((r, i) => (
              <div key={r.key} className="flex justify-between gap-2 border-b border-dashed border-[var(--border-primary)] py-1.5 text-sm last:border-0">
                <span className="truncate">{(i + 1).toLocaleString('fa-IR')}. {r.name}</span>
                <span className="shrink-0 tabular-nums">{formatNumber(r.total)}</span>
              </div>
            ))}
          </section>
        ))}
        <section className={card}>
          <h3 className="mb-2 text-sm font-semibold">آخرین فاکتورها</h3>
          {data.recent.length === 0 ? <p className="text-xs text-[var(--text-tertiary)]">فاکتوری ثبت نشده است</p> : data.recent.map((r) => (
            <Link key={r.kind + r.id} href={`${base}/${r.kind}/${r.id}`} className="flex justify-between gap-2 border-b border-dashed border-[var(--border-primary)] py-1.5 text-sm last:border-0 hover:text-[var(--text-primary)]">
              <span className="truncate">{r.kind === 'sale' ? 'فروش' : 'خرید'} {r.number.toLocaleString('fa-IR')} — {r.party_name}</span>
              <span className="shrink-0 text-xs text-[var(--text-tertiary)]">{formatIsoJalali(r.date)}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
