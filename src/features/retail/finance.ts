import { z } from 'zod';
import { latin } from './catalog';
import type { InvoiceInput } from '@/features/store/invoices/types';
import type { VoucherInput, VoucherKind } from '@/features/treasury/core/types';

const decimal = (places: number) => z.string().transform((value) => latin(value).replace(/[,٬]/g, '').replace('٫', '.'))
  .pipe(z.string().regex(new RegExp(`^\\d{1,14}(\\.\\d{1,${places}})?$`), `عدد معتبر با حداکثر ${places} رقم اعشار وارد کنید.`));
const positive = (places: number) => decimal(places).refine((value) => /[1-9]/.test(value), 'مقدار باید بیشتر از صفر باشد.');
export const financeDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ را انتخاب کنید.').refine((value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'تاریخ نامعتبر است.');
export const purchaseSchema = z.object({
  clientRequestId: z.string().uuid(), fiscalYearId: z.string().uuid(), date: financeDate, partyId: z.string().uuid('فروشنده را انتخاب کنید.'),
  warehouseId: z.string().uuid('انبار را انتخاب کنید.'), supplierNumber: z.string().trim().max(100), description: z.string().trim().max(1000), vat: z.boolean(),
  lines: z.array(z.object({ variantId: z.string().uuid('کالا را انتخاب کنید.'), unitId: z.string().uuid(), quantity: positive(4), unitPrice: decimal(4) })).min(1, 'حداقل یک کالا اضافه کنید.').max(100),
});
export type RetailPurchaseInput = z.input<typeof purchaseSchema>;
export const voucherSchema = z.object({
  clientRequestId: z.string().uuid(), date: financeDate, partyId: z.string().uuid('طرف حساب را انتخاب کنید.'),
  description: z.string().trim().max(1000),
  allocationInvoiceId: z.string().uuid().optional(),
  registerShiftId: z.string().uuid().optional(),
  lines: z.array(z.object({ method: z.enum(['cash', 'pos', 'transfer', 'bank']), accountId: z.string().uuid('حساب دریافت یا پرداخت را انتخاب کنید.'),
    amount: positive(2), reference: z.string().trim().max(100) })).min(1).max(20),
}).refine((input) => !input.registerShiftId || input.lines.some((line) => line.method === 'cash'), 'برای ارتباط با شیفت، حداقل یک ردیف نقدی لازم است.');
export type RetailVoucherInput = z.input<typeof voucherSchema>;
export const financialKind = z.enum(['receipt', 'payment']);
export const simpleMethods = { receipt: ['cash', 'pos', 'transfer'], payment: ['cash', 'bank'] } as const;

export function purchaseBody(input: z.output<typeof purchaseSchema>): InvoiceInput {
  return { client_request_id: input.clientRequestId, fiscal_year_id: input.fiscalYearId, invoice_date: input.date, party_id: input.partyId,
    settlement_type: 'credit', vat_enabled: input.vat, description: input.description, supplier_invoice_number: input.supplierNumber, charges: [],
    lines: input.lines.map((line) => ({ line_type: 'goods', variant_id: line.variantId, warehouse_id: input.warehouseId, unit_id: line.unitId,
      service_id: null, quantity: line.quantity, unit_price: line.unitPrice, discount_mode: 'amount', discount_percent: '0', discount_amount: '0', description: '' })),
  };
}
export function voucherBody(input: z.output<typeof voucherSchema>): VoucherInput {
  const cents = input.lines.reduce((sum, line) => {
    const [whole, fraction = ''] = line.amount.split('.');
    return sum + BigInt(whole) * 100n + BigInt((fraction + '00').slice(0, 2));
  }, 0n);
  const allocationAmount = `${cents / 100n}${cents % 100n ? `.${String(cents % 100n).padStart(2, '0').replace(/0+$/, '')}` : ''}`;
  return { client_request_id: input.clientRequestId, voucher_date: input.date, party_id: input.partyId, description: input.description,
    ...(input.registerShiftId ? { register_shift_id: input.registerShiftId } : {}),
    ...(input.allocationInvoiceId ? { allocations: [{ invoice_id: input.allocationInvoiceId, amount: allocationAmount }] } : {}),
    lines: input.lines.map((line) => ({ method: line.method, cash_account_id: line.accountId, amount: line.amount, reference: line.reference })) };
}
export function allowedVoucherMethods(kind: VoucherKind, input: z.output<typeof voucherSchema>) {
  return input.lines.every((line) => (simpleMethods[kind] as readonly string[]).includes(line.method));
}
export type FinancialResult<T> = { status: 'success'; data: T } | { status: 'error'; message: string; uncertain: boolean };
