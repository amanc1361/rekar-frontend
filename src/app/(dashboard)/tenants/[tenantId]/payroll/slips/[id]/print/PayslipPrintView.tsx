'use client';

// چاپ فیش حقوقی روی قالب واحد (PrintSheet): مشخصات و کارکرد صفحه‌ی اول، دریافتی‌ها و کسورات، خالص پرداختی و امضا؛ چاپ خودکار
import { useState } from 'react';
import { PrintPreviewShell } from '@/components/print/PrintPreviewShell';
import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, type SheetColumn, type SheetRow } from '@/components/print/sheet/PrintSheet';
import type { PayrollSlip } from '@/features/payroll/types';
import { formatDate, toFa } from '@/lib/utils';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import type { Tenant } from '@/types/api';

const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const STATUS: Record<string, string> = { draft: 'پیش‌نویس', finalized: 'دائم‌شده', paid: 'پرداخت‌شده', cancelled: 'لغو شده' };
const PAYMENT: Record<string, string> = { bank_transfer: 'حواله بانکی', cash: 'نقدی', cheque: 'چک' };
const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;

type Item = { title: string; amount: string | number };
const columns: SheetColumn<Item>[] = [
  { key: 'title', header: 'شرح', width: 65, wrap: true, render: (r) => r.title },
  { key: 'amount', header: 'مبلغ (ریال)', width: 35, align: 'num', render: (r) => sheetMoney(n(r.amount)) },
];

export function PayslipPrintView({ slip: s, tenant }: { slip: PayrollSlip; tenant: Tenant | null }) {
  const [printing, setPrinting] = useState(true);
  const period = `${MONTHS[s.period_month_jalali - 1] ?? ''} ${toFa(s.period_year_jalali)}`;
  const rows: SheetRow<Item>[] = [
    { $group: 'دریافتی‌ها' },
    { title: 'حقوق پایه', amount: s.base_salary_actual }, { title: 'حق مسکن', amount: s.housing_allowance },
    { title: 'بن خواروبار', amount: s.food_allowance }, { title: 'حق اولاد', amount: s.child_allowance },
    { title: 'ایاب و ذهاب', amount: s.transportation_allowance }, { title: `اضافه‌کاری (${toFa(s.overtime_hours)} ساعت)`, amount: s.overtime_amount },
    { title: 'پاداش', amount: s.bonus },
    { $subtotal: 'جمع دریافتی', values: { amount: sheetNum(n(s.total_earnings)) } },
    { $group: 'کسورات' },
    { title: 'بیمه (سهم کارمند ۷٪)', amount: s.insurance_employee_share }, { title: 'مالیات بر حقوق', amount: s.tax },
    { title: 'قسط وام', amount: s.loan_deduction }, { title: 'مساعده', amount: s.advance_deduction },
    ...s.other_deductions.map((d): Item => ({ title: d.title || 'کسر متفرقه', amount: d.amount })),
    { $subtotal: 'جمع کسورات', values: { amount: sheetNum(n(s.total_deductions)) } },
  ];
  return (
    <PrintPreviewShell title={`فیش حقوقی ${s.employee_name} — ${period}`} onPrint={() => setPrinting(true)}>
      {printing && (
        <PrintSheet<Item> title="فیش حقوقی" columns={columns} rows={rows} totalLabel={false} onDone={() => setPrinting(false)}
          company={tenant ? { name: tenant.legal_name?.trim() || tenant.name, logo: tenant.logo_url } : undefined}
          meta={[<>دوره: <b>{period}</b></>, <>شماره فیش: <b>{toFa(s.slip_no)}</b></>, <>وضعیت: <b>{STATUS[s.status] ?? s.status}</b></>]}
          info={<SheetInfo cols={3} items={[
            { k: 'نام و نام خانوادگی', v: <b>{s.employee_name}</b> }, { k: 'کد پرسنلی', v: toFa(s.employee_personnel_code) },
            { k: 'حکم استخدام', v: s.contract_no ? toFa(s.contract_no) : '—' }, { k: 'شماره شبا', v: <span dir="ltr">{s.employee_bank_sheba || '—'}</span> },
            { k: 'روزهای کارکرد', v: toFa(s.working_days) }, { k: 'مرخصی استحقاقی', v: toFa(s.vacation_days) },
            { k: 'مرخصی استعلاجی', v: toFa(s.sick_days) }, { k: 'مرخصی بدون حقوق', v: toFa(s.unpaid_leave_days) },
            { k: 'پرداخت', v: <>{PAYMENT[s.payment_method ?? ''] ?? '—'}{s.payment_date ? ` — ${formatDate(s.payment_date)}` : ''}{s.payment_ref ? ` — ${s.payment_ref}` : ''}</> },
          ]} note={s.notes ? <><b>توضیحات:</b> {s.notes}</> : undefined} />}
          after={<>
            <div className="ps-box" style={{ fontSize: '10pt' }}><b>خالص پرداختی:</b> {sheetNum(n(s.net_payable))} ریال — {amountToPersianWords(n(s.net_payable))} ریال</div>
            <SheetSignatures labels={['امضای کارمند', 'امور مالی']} />
          </>} />
      )}
    </PrintPreviewShell>
  );
}
