'use client';

// چاپ حواله‌ی مواد اولیه به تولید روی قالب واحد (PrintSheet)؛ چاپ خودکار هنگام باز شدن صفحه
import { useState } from 'react';
import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import type { MaterialIssue, MaterialIssueItem } from '@/features/manufacturing/types';
import { PrintPreviewShell } from '@/components/print/PrintPreviewShell';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Tenant } from '@/types/api';

type Props = { issue: MaterialIssue; tenant?: Tenant | null };
const STATUS: Record<string, string> = { draft: 'پیش‌نویس', posted: 'ثبت دائم', cancelled: 'لغو شده' };
const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;

const columns: SheetColumn<MaterialIssueItem>[] = [
  { key: 'no', header: 'ردیف', width: 5, align: 'center', render: (_r, i) => sheetNum(i + 1) },
  { key: 'code', header: 'کد ماده', width: 11, align: 'center', render: (r) => toFa(r.product_code ?? '') },
  { key: 'name', header: 'شرح ماده', width: 28, wrap: true, render: (r) => r.product_name },
  { key: 'unit', header: 'واحد', width: 7, align: 'center', render: (r) => r.unit ?? '' },
  { key: 'qty', header: 'مقدار', width: 9, align: 'num', render: (r) => sheetNum(n(r.quantity), 4) },
  { key: 'fi', header: 'فی', width: 11, align: 'num', render: (r) => sheetMoney(n(r.unit_cost)) },
  { key: 'amount', header: 'مبلغ', width: 13, align: 'num', render: (r) => sheetMoney(n(r.total_cost)), carry: 'sum', value: (r) => n(r.total_cost) },
  { key: 'notes', header: 'توضیحات', width: 16, wrap: true, render: (r) => r.notes ?? '' },
];

export function MaterialIssuePrintView({ issue, tenant = null }: Props) {
  const [printing, setPrinting] = useState(true);
  return (
    <PrintPreviewShell title={`حواله‌ی مواد به تولید ${toFa(issue.issue_no)}`} onPrint={() => setPrinting(true)}>
      {printing && (
        <PrintSheet<MaterialIssueItem> title="حواله‌ی مواد اولیه به تولید" columns={issue.total_cost !== undefined ? columns : columns.filter((c) => !['fi', 'amount'].includes(c.key))} rows={issue.items} onDone={() => setPrinting(false)}
          company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
          meta={[<>شماره: <b>{toFa(issue.issue_no)}</b></>, <>تاریخ: <b>{formatIsoJalali(issue.issue_date)}</b></>, <>وضعیت: <b>{STATUS[issue.status] ?? issue.status}</b></>]}
          info={<SheetInfo cols={2} items={[{ k: 'انبار', v: issue.warehouse_name }, { k: 'سفارش تولید', v: issue.order_no ? toFa(issue.order_no) : '—' }]}
            note={issue.notes ? <><b>توضیحات:</b> {issue.notes}</> : undefined} />}
          totalLabel="جمع حواله"
          after={<SheetSignatures labels={['تحویل‌گیرنده (تولید)', 'انباردار', 'مدیر تولید']} />} />
      )}
    </PrintPreviewShell>
  );
}
