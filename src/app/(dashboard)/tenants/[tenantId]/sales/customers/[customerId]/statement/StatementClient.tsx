'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Printer, Search, FileText, Wallet, RotateCcw } from 'lucide-react';
import { Card, CardContent, FormField, Input, Button } from '@/components/ui';
import { cn, formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { CustomerStatement, Tenant } from '@/types/api';
import { StatementPrintView } from './StatementPrintView';

type Props = {
  tenantId: string;
  customerId: string;
  statement: CustomerStatement;
  tenant?: Tenant | null;
};

export function StatementClient({ tenantId, customerId, statement, tenant = null }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [from, setFrom] = useState(statement.from_date);
  const [to, setTo] = useState(statement.to_date);
  const [printDate, setPrintDate] = useState('');

  const apply = () => {
    startTransition(() => {
      router.push(`/tenants/${tenantId}/sales/customers/${customerId}/statement?from=${from}&to=${to}`);
    });
  };

  const handlePrint = () => {
    setPrintDate(new Date().toLocaleDateString('fa-IR'));
    window.dispatchEvent(new Event('rekar:print-request'));
  };

  const getTypeLabel = (t: 'invoice' | 'payment' | 'return') => {
    if (t === 'invoice') return { label: 'فاکتور', icon: FileText };
    if (t === 'payment') return { label: 'دریافت', icon: Wallet };
    return { label: 'برگشت', icon: RotateCcw };
  };

  return (
    <>
      <style>{`
        @media print {
          .statement-screen { display: none !important; }
        }
      `}</style>

      <div className="statement-screen">
        <div className="flex items-center justify-between mt-1 mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">صورتحساب مشتری</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {statement.customer_name} <span className="font-mono text-xs tabular-nums">({statement.customer_code})</span>
            </p>
          </div>
          <Button variant="ghost" iconStart={<Printer size={14} />} onClick={handlePrint}>
            چاپ
          </Button>
        </div>

      {/* Filter */}
      <div className="no-print rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 grid grid-cols-1 md:grid-cols-3 gap-3 items-end mb-4">
        <FormField label="از تاریخ">
          <Input type="date" dir="ltr" value={from} onChange={(e) => setFrom(e.target.value)} />
        </FormField>
        <FormField label="تا تاریخ">
          <Input type="date" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} />
        </FormField>
        <button onClick={apply} disabled={pending}
          className={cn(
            'h-10 px-4 rounded-md text-sm bg-[var(--bg-primary)] border border-[var(--border-primary)]',
            'hover:border-[var(--text-primary)] flex items-center justify-center gap-1'
          )}
        >
          <Search size={14} /> اعمال
        </button>
      </div>

      {/* Summary */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مانده ابتدای دوره</p>
              <p className={`mt-1 text-xl font-bold tabular-nums ${Number(statement.opening_balance) > 0 ? 'text-[var(--warning)]' : 'text-[var(--text-primary)]'}`}>
                {formatNumber(statement.opening_balance)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">جمع بدهکار</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[var(--text-primary)]">{formatNumber(statement.total_debit)}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">فروش به مشتری</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">جمع بستانکار</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[var(--success)]">{formatNumber(statement.total_credit)}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">دریافت‌ها + برگشت</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مانده پایان دوره</p>
              <p className={`mt-1 text-xl font-bold tabular-nums ${Number(statement.closing_balance) > 0 ? 'text-[var(--warning)]' : 'text-[var(--text-primary)]'}`}>
                {formatNumber(statement.closing_balance)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Entries table */}
      <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
            <tr className="border-b border-[var(--border-primary)]">
              <th className="px-3 py-2 text-start w-28">تاریخ</th>
              <th className="px-3 py-2 text-start w-24">نوع</th>
              <th className="px-3 py-2 text-start w-20">شماره</th>
              <th className="px-3 py-2 text-start">شرح</th>
              <th className="px-3 py-2 text-end w-32">بدهکار</th>
              <th className="px-3 py-2 text-end w-32">بستانکار</th>
              <th className="px-3 py-2 text-end w-32">مانده</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <td className="px-3 py-2 text-xs tabular-nums" dir="ltr">{formatIsoJalali(statement.from_date)}</td>
              <td colSpan={3} className="px-3 py-2 text-xs text-[var(--text-tertiary)]">مانده ابتدای دوره</td>
              <td colSpan={2}></td>
              <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(statement.opening_balance)}</td>
            </tr>
            {statement.entries.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-sm text-[var(--text-tertiary)]">
                  هیچ تراکنشی در این بازه ثبت نشده
                </td>
              </tr>
            ) : statement.entries.map((e, idx) => {
              const { label, icon: Icon } = getTypeLabel(e.entry_type);
              const linkBase = e.entry_type === 'payment'
                ? `/tenants/${tenantId}/sales/payments/${e.document_id}`
                : `/tenants/${tenantId}/sales/documents/${e.document_id}`;
              return (
                <tr key={`${e.entry_type}-${e.document_id}-${idx}`} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-2 text-xs tabular-nums" dir="ltr">{formatIsoJalali(e.date)}</td>
                  <td className="px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                      <Icon size={11} />
                      {label}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs tabular-nums">
                    <Link href={linkBase} className="text-[var(--text-primary)] hover:underline">
                      #{toFa(e.document_num)}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-secondary)] truncate">{e.description || '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums">{Number(e.debit) > 0 ? formatNumber(e.debit) : '—'}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">{Number(e.credit) > 0 ? formatNumber(e.credit) : '—'}</td>
                  <td className={`px-3 py-2 text-end tabular-nums font-medium ${Number(e.balance) > 0 ? 'text-[var(--warning)]' : 'text-[var(--text-primary)]'}`}>{formatNumber(e.balance)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-[var(--bg-secondary)] font-medium">
            <tr>
              <td colSpan={4} className="px-3 py-2 text-xs text-[var(--text-tertiary)]">مجموع تراکنش‌ها</td>
              <td className="px-3 py-2 text-end tabular-nums">{formatNumber(statement.total_debit)}</td>
              <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">{formatNumber(statement.total_credit)}</td>
              <td className="px-3 py-2 text-end tabular-nums">{formatNumber(statement.closing_balance)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      </div>

      <StatementPrintView statement={statement} tenant={tenant} printDate={printDate} />
    </>
  );
}
