'use client';

// چاپ تراز آزمایشی (۲/۴/۶ ستونی) روی قالب واحد (PrintSheet): سرستون دوسطحی، ردیف گروه نوع حساب، انتقال جمع ستون‌ها
import { PrintSheet, sheetMoney, type SheetColumn, type SheetRow } from '@/components/print/sheet/PrintSheet';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { reportMeta, usePrintRequest } from '@/features/accounting/print/reportSheet';
import { toFa } from '@/lib/utils';
import type { FiscalYearAccounting, Tenant, TrialBalanceReport, TrialBalanceRow, User } from '@/types/api';
import { buildTrialBalancePrintItems, getTrialBalanceRowTotals, type TrialBalanceNumericTotals } from './trialBalancePrint';

type Props = {
  report: TrialBalanceReport; columns: 2 | 4 | 6; filter: ReportFilterValue; fiscalYears: FiscalYearAccounting[];
  tenant: Tenant | null; user: User | null; printDateTime?: string; level: number;
};

const levelLabel = (level: number) => (level === 1 ? 'کل' : level === 2 ? 'معین' : 'تفصیلی');

export function TrialBalancePrintView({ report, columns, filter, fiscalYears, tenant, user, level }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const money = (k: keyof TrialBalanceNumericTotals, header: string, group: string): SheetColumn<TrialBalanceRow> => ({
    key: k, header, group, width: 12, align: 'num', carry: 'sum',
    value: (r) => getTrialBalanceRowTotals(r)[k], render: (r) => sheetMoney(getTrialBalanceRowTotals(r)[k]),
  });
  const cols: SheetColumn<TrialBalanceRow>[] = [
    { key: 'code', header: 'کد', width: 8, align: 'center', render: (r) => toFa(r.account_code) },
    { key: 'name', header: 'نام حساب', width: columns === 6 ? 24 : columns === 4 ? 30 : 40, wrap: true, render: (r) => r.account_name },
    ...(columns >= 6 ? [money('openingDebit', 'بدهکار', 'افتتاحیه'), money('openingCredit', 'بستانکار', 'افتتاحیه')] : []),
    ...(columns >= 4 ? [money('periodDebit', 'بدهکار', 'گردش دوره'), money('periodCredit', 'بستانکار', 'گردش دوره')] : []),
    money('closingDebit', 'بدهکار', 'مانده'), money('closingCredit', 'بستانکار', 'مانده'),
  ];
  const rows: SheetRow<TrialBalanceRow>[] = buildTrialBalancePrintItems(report.rows).map((it) => (it.kind === 'group' ? { $group: it.label } : it.row));
  return (
    <PrintSheet<TrialBalanceRow> title={`تراز آزمایشی ${toFa(String(columns + 2))} ستونی`} onDone={done} preparedBy={user?.full_name}
      orientation={columns >= 6 ? 'landscape' : 'portrait'}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={reportMeta(<>سطح: <b>{levelLabel(level)}</b>{report.is_balanced ? '' : ' — تراز نیست'}</>, filter, fiscalYears)}
      columns={cols} rows={rows} totalLabel="جمع کل" />
  );
}
