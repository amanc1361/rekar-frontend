import { z } from 'zod';

export const createTenantSchema = z.object({
  name: z.string().min(2, 'نام شرکت حداقل ۲ کاراکتر').max(255),
  legal_name: z.string().max(255).optional().or(z.literal('')),
  national_id: z.string().max(20).optional().or(z.literal('')),
  tax_id: z.string().max(20).optional().or(z.literal('')),
  base_currency_code: z.enum(['IRR', 'IRT', 'USD', 'EUR']).default('IRR'),
  fiscal_year_start: z.coerce.number().int().min(1).max(12).default(1),
  date_format: z.enum(['jalali', 'gregorian']).default('jalali'),
  language: z.enum(['fa', 'en']).default('fa'),
  timezone: z.string().default('Asia/Tehran'),
});

export const inviteMemberSchema = z.object({
  email: z.string().email('ایمیل معتبر نیست'),
});
