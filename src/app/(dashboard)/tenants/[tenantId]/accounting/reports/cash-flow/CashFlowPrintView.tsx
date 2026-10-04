'use client';

// چاپ صورت جریان وجوه نقد روی قالب واحد (PrintSheet): سه بخش فعالیت، سپس تغییر خالص و موجودی ابتدا/پایان دوره
import { PrintSheet } from '@/components/print/sheet/PrintSheet';
import type { CashFlowReport, CashFlowSection } from '@/features/accounting/api';
import { jdate, statementColumns, statementRows, usePrintRequest, type StatementLine } from '@/features/accounting/print/reportSheet';
import type { Tenant, User } from '@/types/api';

type Props = { report: CashFlowReport; tenant: Tenant | null; user: User | null; fiscalYearName: string; printDateTime?: string };

const section = (s: CashFlowSection): StatementLine[] => [
  { kind: 'section', label: s.title, value: null },
  ...s.lines.map((l): StatementLine => ({ kind: l.is_subtotal ? 'subtotal' : 'account', label: l.label, value: Number(l.amount), code: l.account_code, depth: 1 })),
  { kind: 'subtotal', label: `جمع ${s.title}`, value: Number(s.subtotal) },
];

export function CashFlowPrintView({ report, tenant, user, fiscalYearName }: Props) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const lines: StatementLine[] = [
    ...section(report.operating), ...section(report.investing), ...section(report.financing),
    { kind: 'section', label: 'خلاصه', value: null },
    { kind: 'account', label: 'تغییر خالص وجه نقد', value: Number(report.net_cash_change) },
    { kind: 'account', label: 'موجودی وجه نقد در ابتدای دوره', value: Number(report.cash_at_beginning) },
    { kind: 'total', label: 'موجودی وجه نقد در پایان دوره', value: Number(report.cash_at_end) },
  ];
  return (
    <PrintSheet<StatementLine> title="صورت جریان وجوه نقد" onDone={done} preparedBy={user?.full_name} totalLabel={false}
      company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
      meta={[report.method === 'indirect' ? 'روش غیرمستقیم' : 'روش مستقیم', <>از {jdate(report.from_date)} تا {jdate(report.to_date)}</>,
        <>{fiscalYearName ? `دوره‌ی ${fiscalYearName}` : ''}{report.is_balanced ? '' : ' — نامتوازن'}</>]}
      columns={statementColumns()} rows={statementRows(lines)} />
  );
}
