/**
 * Validation schemas for accounting forms
 */
import { z } from 'zod';

// ── Account ──────────────────────────────────────────────────────

export const accountTypeSchema = z.enum([
  'asset', 'liability', 'equity', 'revenue', 'expense',
  'contra_asset', 'contra_revenue',
]);

export const createAccountSchema = z.object({
  parent_id: z.string().optional().or(z.literal('')),
  code: z
    .string()
    .min(1, 'کد سرفصل الزامی است')
    .max(30, 'کد طولانی است')
    .regex(/^\d+$/, 'کد فقط شامل اعداد است'),
  name: z.string().min(1, 'نام سرفصل الزامی است').max(255),
  description: z.string().max(2000).optional(),
  account_type: accountTypeSchema,
  is_postable: z.boolean(),
  required_dimensions: z.array(z.string()).optional(),
  allowed_dimensions: z.array(z.string()).optional(),
});

export type CreateAccountFormData = z.input<typeof createAccountSchema>;

// ── Floating Sub ─────────────────────────────────────────────────

export const createFloatingSubSchema = z.object({
  dimension_type_id: z.string().uuid('نوع تفصیلی الزامی است'),
  code: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined),
    z.string().max(50).optional()
  ),
  name: z.string().min(1, 'نام الزامی است').max(255),
  description: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined),
    z.string().max(2000).optional()
  ),
});

export type CreateFloatingSubFormData = z.input<typeof createFloatingSubSchema>;

// ── Journal Line ─────────────────────────────────────────────────
// مبالغ به صورت string هستند تا دقت decimal حفظ شود

export const journalLineSchema = z
  .object({
    account_id: z.string().uuid('سرفصل را انتخاب کنید'),
    description: z.string().max(500).optional(),
    debit: z.string().regex(/^\d+(\.\d+)?$/, 'مقدار نامعتبر'),
    credit: z.string().regex(/^\d+(\.\d+)?$/, 'مقدار نامعتبر'),
    currency_code: z.string().length(3).optional().or(z.literal('')),
    fc_amount: z.string().optional(),
    exchange_rate: z.string().optional(),
    dimensions: z
      .array(
        z.object({
          dimension_type_id: z.string().uuid(),
          floating_sub_id: z.string().uuid(),
        })
      )
      .optional(),
  })
  .refine(
    (line) => {
      const debit = Number(line.debit);
      const credit = Number(line.credit);
      // یا debit یا credit، نه هردو، نه هیچ‌کدام
      return (debit > 0 && credit === 0) || (debit === 0 && credit > 0);
    },
    { message: 'هر ردیف باید فقط بدهکار یا فقط بستانکار باشد' }
  );

export const createJournalSchema = z
  .object({
    fiscal_year_id: z.string().uuid('دوره مالی را انتخاب کنید'),
    entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ نامعتبر'),
    description: z.string().min(2, 'شرح سند الزامی است').max(500),
    reference_number: z.string().max(50).optional(),
    lines: z.array(journalLineSchema).min(2, 'سند حداقل ۲ ردیف باید داشته باشد'),
  })
  .refine(
    (data) => {
      // مجموع debit = credit
      let totalDebit = 0;
      let totalCredit = 0;
      for (const line of data.lines) {
        totalDebit += Number(line.debit);
        totalCredit += Number(line.credit);
      }
      return Math.abs(totalDebit - totalCredit) < 0.0001;
    },
    {
      message: 'مجموع بدهکار باید با مجموع بستانکار برابر باشد',
      path: ['lines'],
    }
  );

export type CreateJournalFormData = z.input<typeof createJournalSchema>;

// ── Fiscal Year ──────────────────────────────────────────────────

export const createFiscalYearSchema = z
  .object({
    name: z.string().min(1, 'نام دوره مالی الزامی است').max(50),
    description: z.string().max(500, 'شرح نباید بیش از ۵۰۰ کاراکتر باشد').optional(),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ نامعتبر'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ نامعتبر'),
  })
  .refine((d) => new Date(d.start_date) < new Date(d.end_date), {
    message: 'تاریخ پایان باید بعد از تاریخ شروع باشد',
    path: ['end_date'],
  });

export type CreateFiscalYearFormData = z.input<typeof createFiscalYearSchema>;
