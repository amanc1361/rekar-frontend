'use client';

import { useState, useTransition } from 'react';
import { Printer, FileText } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { PrintButton, PrintHeader } from '@/components/print';
import { formatDateTime } from '@/lib/utils';
import { balanceSheetAction, profitLossAction } from '@/features/accounting/actions';
import type {
  FiscalYearAccounting, BalanceSheetReport, PnLReport, Tenant, User,
} from '@/types/api';
import { FinancialStatementsPrintView } from './FinancialStatementsPrintView';
import { renderFinancialStatementsPrint } from './financialStatementsPrint';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null;
  user: User | null;
};

export function FinancialStatementsClient({
  tenantId, fiscalYears, tenant, user,
}: Props) {
  const activeFY = fiscalYears.find((f) => f.status === 'open');
  const defaultFY = activeFY ?? fiscalYears[0];
  const [fyId, setFyId] = useState(defaultFY?.id ?? '');
  const [fromDate, setFromDate] = useState(
    defaultFY?.start_date?.slice(0, 10) ?? '',
  );
  const [toDate, setToDate] = useState(defaultFY?.end_date?.slice(0, 10) ?? '');
  const [includeNonFinal, setIncludeNonFinal] = useState(true);
  const [includeFinal, setIncludeFinal] = useState(true);

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [bs, setBs] = useState<BalanceSheetReport | null>(null);
  const [pnl, setPnl] = useState<PnLReport | null>(null);
  const [printDateTime, setPrintDateTime] = useState('');

  const selectedFY = fiscalYears.find((f) => f.id === fyId);

  function apply() {
    if (!fyId) {
      setError('دوره مالی را انتخاب کنید');
      return;
    }
    setError(null);
    startTransition(async () => {
      // ترازنامه به تاریخ پایان دوره
      const [bsResult, pnlResult] = await Promise.all([
        balanceSheetAction(tenantId, fyId, toDate, includeNonFinal, includeFinal),
        profitLossAction(tenantId, fyId, fromDate, toDate, includeNonFinal, undefined, includeFinal),
      ]);

      if (bsResult.status === 'error') {
        setError(bsResult.message ?? 'خطا در دریافت ترازنامه');
        return;
      }
      if (pnlResult.status === 'error') {
        setError(pnlResult.message ?? 'خطا در دریافت سود و زیان');
        return;
      }
      setBs(bsResult.data);
      setPnl(pnlResult.data);
    });
  }

  function print() {
    if (!bs || !pnl) return;
    const dt = formatDateTime(new Date().toISOString());
    setPrintDateTime(dt);
    setTimeout(() => {
      renderFinancialStatementsPrint({
        balanceSheet: bs,
        profitLoss: pnl,
        tenant,
        user,
        fiscalYearName: selectedFY?.name ?? '',
        printDateTime: dt,
      });
    }, 0);
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end" data-no-print>
        <PrintButton filename="financial-statements" />
      </div>
      <PrintHeader title="صورت‌های مالی" />
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <FormField label="دوره مالی" required>
              <select
                value={fyId}
                onChange={(e) => {
                  const fiscalYear = fiscalYears.find((fy) => fy.id === e.target.value);
                  setFyId(e.target.value);
                  setFromDate(fiscalYear?.start_date.slice(0, 10) ?? '');
                  setToDate(fiscalYear?.end_date.slice(0, 10) ?? '');
                }}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
              >
                {fiscalYears.length === 0 && <option value="">دوره مالی فعالی موجود نیست</option>}
                {fiscalYears.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="از تاریخ" hint="برای سود و زیان">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                dir="ltr"
              />
            </FormField>
            <FormField label="تا تاریخ" hint="برای هر دو گزارش">
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                dir="ltr"
              />
            </FormField>
            <FormField label="گزینه‌ها">
              <label className="flex items-center gap-2 h-10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeNonFinal}
                  onChange={(e) => setIncludeNonFinal(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span className="text-sm">موقت</span>
              </label>
              <label className="flex items-center gap-2 h-10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFinal}
                  onChange={(e) => setIncludeFinal(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span className="text-sm">دائم</span>
              </label>
            </FormField>
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-secondary)]">
            <Button onClick={apply} loading={pending} iconStart={<FileText size={14} />}>
              تهیه گزارش
            </Button>
            {bs && pnl && (
              <Button variant="outline" onClick={print} iconStart={<Printer size={14} />}>
                چاپ
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {bs && pnl && (
        <FinancialStatementsPrintView
          balanceSheet={bs}
          profitLoss={pnl}
          tenant={tenant}
          user={user}
          fiscalYearName={selectedFY?.name ?? ''}
          printDateTime={printDateTime || formatDateTime(new Date().toISOString())}
        />
      )}
    </div>
  );
}
