'use client';

import { useEffect, useState, useTransition } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { Alert, Button, FormField } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { liquidityAction, reportExcelAction } from '../core/actions';
import { KIND_LABEL, type AccountKind, type Liquidity } from '../core/types';
import { BalanceText, downloadBase64 } from '../core/ui';
import { LiquidityPrint } from '../core/print';
import { requestPrint } from '@/components/print/sheet/PrintSheet';

export function LiquidityReport({ tenantId, company }: { tenantId: string; company: string }) {
  const [asOf, setAsOf] = useState(todayIsoDate());
  const [data, setData] = useState<Liquidity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    start(async () => {
      const r = await liquidityAction(tenantId, asOf);
      if (r.status === 'error') return setError(r.message);
      setError(null);
      setData(r.data);
    });
  }, [tenantId, asOf]);
  const excel = () => start(async () => {
    const r = await reportExcelAction(tenantId, `/treasury/reports/liquidity?as_of=${asOf}`);
    if (r.status === 'error') return setError(r.message);
    downloadBase64(r.data.data, r.data.filename);
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <FormField label="مانده تا پایان روز" htmlFor="lq_date"><JalaliDateInput id="lq_date" value={asOf} onChange={setAsOf} /></FormField>
        <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={excel} disabled={pending}>Excel</Button>
        <Button variant="outline" iconStart={<Printer size={14} />} onClick={requestPrint}>چاپ</Button>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {data && (
        <>
          <div className="hidden text-center print:block"><div className="font-bold">{company}</div><div>گزارش وضعیت نقدینگی — تا پایان {formatDate(data.as_of)}</div></div>
          {(['bank', 'cash', 'petty'] as AccountKind[]).map((k) => {
            const rows = data.rows.filter((r) => r.kind === k);
            return (
              <div key={k} className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                    <tr><th className="px-3 py-2 text-start" colSpan={2}>{k === 'bank' ? 'بانک‌ها' : k === 'cash' ? 'صندوق‌ها' : 'تنخواه‌ها'}</th>
                      <th className="px-3 py-2 text-start">{k === 'bank' ? 'بانک' : k === 'petty' ? 'مسئول' : ''}</th><th className="px-3 py-2 text-end">مانده</th></tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-3 text-center text-[var(--text-tertiary)]">حسابی تعریف نشده است.</td></tr>}
                    {rows.map((r) => (
                      <tr key={r.id} className="border-t border-[var(--border-primary)]">
                        <td className="px-3 py-2" dir="ltr">{r.code}</td><td className="px-3 py-2">{r.title}{!r.is_active && <span className="ms-1 text-xs text-[var(--text-tertiary)]">(غیرفعال)</span>}</td>
                        <td className="px-3 py-2">{k === 'bank' ? r.bank_name : r.custodian_name}</td>
                        <td className="px-3 py-2 text-end"><BalanceText value={r.balance} /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr className="border-t-2 border-[var(--border-primary)] font-semibold"><td colSpan={3} className="px-3 py-2">مجموع {KIND_LABEL[k]}</td>
                    <td className="px-3 py-2 text-end"><BalanceText value={data.totals[k]} /></td></tr></tfoot>
                </table>
              </div>
            );
          })}
          <div className="rounded-lg bg-[var(--bg-secondary)] px-4 py-3 text-base font-bold">مجموع نقدینگی: <BalanceText value={data.total} /></div>
          <p className="text-xs text-[var(--text-tertiary)]">منبع مانده‌ها: دفتر حسابداری (اسناد موقت و قطعی تا پایان روز انتخاب‌شده).</p>
        </>
      )}
      {data && <LiquidityPrint data={data} companyName={company} />}
    </div>
  );
}
