import type { BankAccountType } from '@/types/api';

export function bankAccountTypeLabel(t: BankAccountType): string {
  const labels: Record<BankAccountType, string> = {
    current: 'جاری',
    savings: 'پس‌انداز',
    loan: 'تسهیلات',
    other: 'سایر',
  };
  return labels[t] || t;
}

// Persian-friendly amount formatting
