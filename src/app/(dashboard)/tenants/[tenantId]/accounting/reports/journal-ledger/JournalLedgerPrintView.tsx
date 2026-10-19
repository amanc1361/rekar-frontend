'use client';

// چاپ دفتر روزنامه روی قالب واحد (PrintSheet): سرسطر هر سند (شماره، تاریخ، شرح، وضعیت) و ردیف‌های آن؛ انتقال جمع بدهکار/بستانکار
import { PrintSheet, sheetMoney, sheetNum, type SheetColumn, type SheetRow } from '@/components/print/sheet/PrintSheet';
import type { ReportFilterValue } from '@/features/accounting/components/ReportFilterBar';
import { jdate, reportMeta, toNum, usePrintRequest } from '@/features/accounting/print/reportSheet';
import { toFa } from '@/lib/utils';
import type { FiscalYearAccounting, JLLine, JLRow, Tenant, User } from '@/types/api';

type Props = { entries: JLRow[]; filter: ReportFilterValue; fiscalYears: FiscalYearAccounting[]; tenant: Tenant | null; user: User | null; printDateTime?: string };

const STATUS: Record<string, string> = { draft: 'پیش‌نویس', temp: 'موقت', final: 'دائم', voided: 'لغوشده' };

const columns: SheetColumn<JLLine>[] = [
  { key: 'no', header: 'ردیف', width: 5, align: 'center', render: (l) => sheetNum(l.line_no) },
  { key: 'code', header: 'کد حساب', width: 9, align: 'center', render: (l) => toFa(l.account_code) },
  {
    key: 'name', header: 'نام حساب / تفصیلی', width: 26, wrap: true,
    render: (l) => <>{l.account_name}{l.dimensions_label && <div style={{ fontSize: '7pt', color: '#555' }}>{toFa(l.dimensions_label)}</div>}</>,
  },
  { key: 'desc', header: 'شرح', width: 34, wrap: true, render: (l) => l.description },
  { key: 'debit', header: 'بدهکار', width: 13, align: 'num', render: (l) => sheetMoney(l.debit), carry: 'sum', value: (l) => toNum(l.debit) },
  { key: 'credit', header: 'بستانکار', width: 13, align: 'num', render: (l) => sheetMoney(l.credit), carry: 'sum', value: (l) => toNum(l.credit) },
];

export function JournalLedgerPrintView({ entries, filter, fiscalYears, tenant, user }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const rows: SheetRow<JLLine>[] = entries.flatMap((e) => [
    { $group: <>سند {toFa(String(e.document_number))} — {jdate(e.entry_date)}{e.description ? ` — ${e.description}` : ''}{e.status !== 'final' ? ` (${STATUS[e.status] ?? e.status})` : ''}</> },
    ...e.lines,
  ]);
  return (
    <PrintSheet<JLLine> title="دفتر روزنامه" onDone={done} preparedBy={user?.full_name}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={reportMeta(<>{sheetNum(entries.length)} سند</>, filter, fiscalYears)} columns={columns} rows={rows} totalLabel="جمع کل" />
  );
}
