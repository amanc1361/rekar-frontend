'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Loader2, Phone, UserRound } from 'lucide-react';
import {
  getCustomerAction,
  getCustomerBalanceAction,
  listSalesDocsAction,
} from '@/features/sales/actions';
import { formatNumber } from '@/lib/utils/format';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Customer, CustomerBalance, SalesDocument } from '@/types/api';

const STATUS_LABEL: Record<string, string> = {
  draft: 'پیش‌نویس', confirmed: 'تأییدشده', voided: 'باطل‌شده', paid: 'تسویه',
};

export function CustomerQuickView({ tenantId, customerId }: { tenantId: string; customerId: string }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [balance, setBalance] = useState<CustomerBalance | null>(null);
  const [invoices, setInvoices] = useState<SalesDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      getCustomerAction(tenantId, customerId),
      getCustomerBalanceAction(tenantId, customerId),
      listSalesDocsAction(tenantId, { customer_id: customerId, type: 'invoice', per_page: 5, page: 1 }),
    ])
      .then(([c, b, docs]) => {
        if (!alive) return;
        if (c.status !== 'success') {
          setError(c.message);
          return;
        }
        setCustomer(c.data);
        if (b.status === 'success') setBalance(b.data);
        if (docs.status === 'success') setInvoices(docs.data.slice(0, 5));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tenantId, customerId]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 size={20} className="animate-spin text-[var(--text-tertiary)]" />
      </div>
    );
  }
  if (error || !customer) {
    return <p className="py-8 text-center text-sm text-[var(--danger)]">{error ?? 'مشتری پیدا نشد'}</p>;
  }

  const bal = Number(balance?.balance ?? 0);
  const limit = Number(customer.credit_limit ?? 0);
  const usedPct = limit > 0 ? Math.min(100, Math.round((Math.max(bal, 0) / limit) * 100)) : 0;
  const remaining = limit > 0 ? limit - Math.max(bal, 0) : null;

  return (
    <div className="space-y-5 text-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-secondary)]">
          <UserRound size={20} className="text-[var(--text-tertiary)]" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-[var(--text-primary)]">{customer.name}</h2>
          <p className="text-xs text-[var(--text-tertiary)]">
            <span className="font-mono">{customer.code}</span>
            {customer.phone && (
              <>
                {' · '}
                <a href={`tel:${customer.phone}`} className="inline-flex items-center gap-0.5 hover:underline" dir="ltr">
                  <Phone size={10} />
                  {customer.phone}
                </a>
              </>
            )}
          </p>
        </div>
      </div>

      {/* مانده — مهم‌ترین عدد وسط فاکتور */}
      <div className="rounded-lg bg-[var(--bg-secondary)] px-3 py-3">
        <div className="text-[11px] text-[var(--text-tertiary)]">مانده‌ی حساب</div>
        <div
          className={`mt-0.5 text-xl font-semibold tabular-nums ${
            bal > 0 ? 'text-[var(--danger)]' : bal < 0 ? 'text-[var(--success)]' : 'text-[var(--text-primary)]'
          }`}
        >
          {formatNumber(String(Math.abs(bal)))}
          <span className="ms-1.5 text-xs font-normal text-[var(--text-tertiary)]">
            {bal > 0 ? 'بدهکار' : bal < 0 ? 'بستانکار' : 'تسویه'}
          </span>
        </div>
        {balance && (
          <div className="mt-2 flex justify-between text-[11px] text-[var(--text-tertiary)]">
            <span>جمع فاکتورها {formatNumber(balance.total_invoices)}</span>
            <span>دریافتی {formatNumber(balance.total_paid)}</span>
          </div>
        )}
      </div>

      {/* سقف اعتبار — فقط اگر تعریف شده */}
      {limit > 0 && (
        <section>
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="text-[var(--text-tertiary)]">سقف اعتبار</span>
            <span className="tabular-nums text-[var(--text-secondary)]">{formatNumber(String(limit))}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${usedPct}%`,
                background: usedPct >= 90 ? 'var(--danger)' : usedPct >= 70 ? 'var(--warning)' : 'var(--success)',
              }}
            />
          </div>
          {remaining !== null && (
            <p className={`mt-1 text-[11px] ${remaining <= 0 ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]'}`}>
              {remaining <= 0
                ? 'از سقف اعتبار گذشته است'
                : `باقی‌مانده‌ی اعتبار: ${formatNumber(String(remaining))}`}
            </p>
          )}
        </section>
      )}

      {/* آخرین فاکتورها */}
      {invoices.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-xs font-medium text-[var(--text-tertiary)]">آخرین فاکتورها</h3>
          <div className="divide-y divide-[var(--border-primary)] rounded-lg border border-[var(--border-primary)]">
            {invoices.map((d) => (
              <Link
                key={d.id}
                href={`/tenants/${tenantId}/sales/documents/${d.id}`}
                className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-[var(--bg-secondary)]"
              >
                <span className="w-10 shrink-0 font-mono text-[var(--text-tertiary)]">{d.document_number}</span>
                <span className="w-16 shrink-0 text-[var(--text-tertiary)]">{formatIsoJalali(d.document_date)}</span>
                <span className="min-w-0 flex-1 truncate text-[var(--text-tertiary)]">
                  {STATUS_LABEL[d.status] ?? d.status}
                </span>
                <span className="tabular-nums">{formatNumber(d.total_amount)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link
        href={`/tenants/${tenantId}/sales/customers/${customerId}`}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-primary)] px-3 py-2 text-xs hover:bg-[var(--bg-secondary)]"
      >
        <ExternalLink size={12} />
        صفحه‌ی مشتری
      </Link>
    </div>
  );
}
