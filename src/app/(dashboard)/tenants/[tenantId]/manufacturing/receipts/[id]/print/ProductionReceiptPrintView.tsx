'use client';

// چاپ رسید محصول تولیدی روی قالب واحد (PrintSheet)؛ چاپ خودکار هنگام باز شدن صفحه
import { useState } from 'react';
import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import type { ProductionReceipt } from '@/features/manufacturing/types';
import { PrintPreviewShell } from '@/components/print/PrintPreviewShell';
import { amountToPersianWords, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { Tenant } from '@/types/api';

type Props = { receipt: ProductionReceipt; tenant?: Tenant | null };
const STATUS: Record<string, string> = { draft: 'پیش‌نویس', posted: 'ثبت دائم', cancelled: 'لغو شده' };
const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;

export function ProductionReceiptPrintView({ receipt: r, tenant = null }: Props) {
  const [printing, setPrinting] = useState(true);
  const columns: SheetColumn<ProductionReceipt>[] = [
    { key: 'code', header: 'کد محصول', width: 12, align: 'center', render: (x) => toFa(x.product_code ?? '') },
    { key: 'name', header: 'شرح محصول', width: 30, wrap: true, render: (x) => x.product_name },
    { key: 'qty', header: r.output_kind === 'defective' ? 'مقدار معیوب' : 'مقدار سالم', width: 11, align: 'num', render: (x) => sheetNum(n(x.quantity), 4) },
    { key: 'defective', header: 'معیوب همراه', width: 11, align: 'num', render: (x) => n(x.defective_quantity) ? sheetNum(n(x.defective_quantity), 4) : '' },
    { key: 'waste', header: 'ضایعات', width: 10, align: 'num', render: (x) => (n(x.wasted_quantity) ? sheetNum(n(x.wasted_quantity), 4) : '') },
    { key: 'fi', header: 'بهای واحد (فی)', width: 14, align: 'num', render: (x) => sheetMoney(n(x.unit_cost)) },
    { key: 'amount', header: 'بهای کل', width: 15, align: 'num', render: (x) => sheetMoney(n(x.total_cost)) },
  ];
  return (
    <PrintPreviewShell title={`رسید محصول تولیدی ${toFa(r.receipt_no)}`} onPrint={() => setPrinting(true)}>
      {printing && (
        <PrintSheet<ProductionReceipt> title="رسید محصول تولیدی" columns={r.total_cost !== undefined ? columns : columns.filter((c) => !['fi', 'amount'].includes(c.key))} rows={[r]} totalLabel={false} onDone={() => setPrinting(false)}
          company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
          meta={[<>شماره: <b>{toFa(r.receipt_no)}</b></>, <>تاریخ: <b>{formatIsoJalali(r.receipt_date)}</b></>, <>وضعیت: <b>{STATUS[r.status] ?? r.status}</b></>]}
          info={<SheetInfo cols={2} items={[{ k: 'نوع خروجی', v: r.output_kind === 'defective' ? `معیوب · ${r.defect_reason}` : n(r.defective_quantity) ? `سالم و معیوب · ${r.defect_reason}` : 'سالم' }, { k: 'انبار مقصد', v: r.warehouse_name }, { k: 'سفارش تولید', v: r.order_no ? toFa(r.order_no) : '—' }, { k: 'زمان واقعی', v: r.actual_minutes == null ? 'ثبت‌نشده' : `${toFa(r.actual_minutes)} دقیقه` }]}
            note={r.notes ? <><b>توضیحات:</b> {r.notes}</> : undefined} />}
          after={<>
            <div className="ps-box"><b>بهای کل به حروف:</b> {amountToPersianWords(n(r.total_cost))}</div>
            <SheetSignatures labels={['تحویل‌دهنده (مسئول تولید)', 'تحویل‌گیرنده (انباردار)', 'مدیر کنترل کیفیت']} />
          </>} />
      )}
    </PrintPreviewShell>
  );
}
