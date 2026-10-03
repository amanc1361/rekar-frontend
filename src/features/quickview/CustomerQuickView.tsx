'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Loader2, Phone, UserRound } from 'lucide-react';
import { invoicePartyInfoAction, listInvoicesAction } from '@/features/store/invoices/actions';
import type { Invoice, PartyInfo } from '@/features/store/invoices/types';
import { formatNumber } from '@/lib/utils/format';
import { formatIsoJalali } from '@/lib/utils/jalali';

/** نمای سریع طرف حساب: کد، نام، موبایل، مانده (از Accounting) و آخرین فاکتورهای فروش فروشگاه */
export function CustomerQuickView({ tenantId, customerId }: { tenantId: string; customerId: string }) {
  const [party, setParty] = useState<PartyInfo | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      invoicePartyInfoAction('sale', tenantId, customerId),
      listInvoicesAction('sale', tenantId, { page: 1, pageSize: 5, sort: 'invoice_number', dir: 'desc', filters: {}, extra: { party_id: customerId } }),
    ]).then(([p, list]) => {
      if (!alive) return;
      if (p.status !== 'success') { setError(p.message); return; }
      setParty(p.data);
      if (!('error' in list)) setInvoices(list.items);
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [tenantId, customerId]);

  if (loading) return <div className="flex items-center justify-center p-8 text-[var(--text-tertiary)]"><Loader2 size={18} className="animate-spin" /></div>;
  if (error || !party) return <div className="p-4 text-sm text-[var(--danger)]">{error ?? 'طرف حساب یافت نشد'}</div>;
  const bal = Number(party.balance);
  return (
    <div className="space-y-4 p-4 text-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-secondary)]"><UserRound size={18} /></div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{party.name}</div>
          <div className="text-xs text-[var(--text-tertiary)]">کد {party.code}</div>
        </div>
        <Link href={`/tenants/${tenantId}/store/parties/${party.id}`} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]" title="مشاهده طرف حساب"><ExternalLink size={16} /></Link>
      </div>
      {party.mobile && <div className="flex items-center gap-2 text-[var(--text-secondary)]"><Phone size={14} /><span dir="ltr">{party.mobile}</span></div>}
      <div className="rounded-lg bg-[var(--bg-secondary)] px-3 py-2">
        مانده: <b className={bal < 0 ? 'text-[var(--danger)]' : ''}>{formatNumber(Math.abs(bal))}</b> {bal > 0 ? 'بدهکار' : bal < 0 ? 'بستانکار' : ''}
      </div>
      <div>
        <div className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">آخرین فاکتورهای فروش</div>
        {invoices.length === 0 ? <div className="text-xs text-[var(--text-tertiary)]">فاکتوری ثبت نشده است</div> : invoices.map((i) => (
          <Link key={i.id} href={`/tenants/${tenantId}/store/invoices/sale/${i.id}`} className="flex justify-between border-b border-dashed border-[var(--border-primary)] py-1 hover:text-[var(--text-primary)]">
            <span>#{i.invoice_number.toLocaleString('fa-IR')} — {formatIsoJalali(i.invoice_date)}</span>
            <span className="tabular-nums">{formatNumber(i.final_amount)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
