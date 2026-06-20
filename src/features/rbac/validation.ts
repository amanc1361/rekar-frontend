import { z } from 'zod';

export const createRoleSchema = z.object({
  name: z
    .string()
    .min(2, 'نام نقش حداقل ۲ کاراکتر باشد')
    .max(100, 'نام نقش طولانی است')
    .regex(/^[\u0600-\u06FFa-zA-Z0-9\s_\-]+$/, 'نام شامل کاراکترهای غیرمجاز است'),
  description: z.string().max(500, 'توضیحات طولانی است').optional(),
});

export type CreateRoleFormData = z.input<typeof createRoleSchema>;
