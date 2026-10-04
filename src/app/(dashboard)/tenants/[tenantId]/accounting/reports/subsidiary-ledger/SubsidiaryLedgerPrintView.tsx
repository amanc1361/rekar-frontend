'use client';

// چاپ دفتر معین روی قالب واحد (PrintSheet). بدون گروه‌بندی: مانده‌ی اول دوره و انتقال؛ با گروه‌بندی تفصیلی:
// هر گروه با عنوان، مانده‌ی اول دوره، ردیف‌ها و جمع گروه (انتقال مانده در شکست صفحه = مانده‌ی جاری همان گروه)
import { PrintSheet, sheetMoney, sheetNum, type SheetRow } from '@/components/print/sheet/PrintSheet';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { direction, ledgerColumns, ledgerOpening, reportMeta, toNum, usePrintRequest } from '@/features/accounting/print/reportSheet';
import { toFa } from '@/lib/utils';
import type { FiscalYearAccounting, LedgerAccount, SLReport, SLRow, TafsiliType, Tenant, User } from '@/types/api';

type Props = {
  report: SLReport; account: LedgerAccount; dimensionType: TafsiliType | null; filter: ReportFilterValue;
  fiscalYears: FiscalYearAccounting[]; tenant: Tenant | null; user: User | null; printDateTime?: string;
};

export function SubsidiaryLedgerPrintView({ report, dimensionType, filter, fiscalYears, tenant, user }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const grouped = report.groups.length > 1 || (report.groups.length === 1 && !!report.groups[0].group_label);
  const single = report.groups[0];
  let rows: SheetRow<SLRow>[] = single?.rows ?? [];
  if (grouped) {
    rows = report.groups.flatMap((g): SheetRow<SLRow>[] => {
      const open = toNum(g.opening_balance);
      const last = g.rows.length ? toNum(g.rows[g.rows.length - 1].running_balance) : open;
      return [
        { $group: g.group_label || '—' },
        { $subtotal: 'مانده‌ی اول دوره', values: { dir: direction(open), bal: sheetNum(Math.abs(open)) } },
        ...g.rows,
        { $subtotal: `جمع ${g.group_label}`, values: { debit: sheetMoney(g.total_debit), credit: sheetMoney(g.total_credit), dir: direction(last), bal: sheetNum(Math.abs(last)) } },
      ];
    });
  }
  const subject = <>حساب: <b>{toFa(report.account_code)} — {report.account_name}</b>{grouped && dimensionType ? ` — به تفکیک ${dimensionType.name}` : ''}</>;
  return (
    <PrintSheet<SLRow> title="دفتر معین" onDone={done} preparedBy={user?.full_name}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={reportMeta(subject, filter, fiscalYears)} columns={ledgerColumns<SLRow>()} rows={rows}
      opening={!grouped && single ? ledgerOpening(single.opening_balance) : undefined} totalLabel="جمع گردش دوره" />
  );
}
