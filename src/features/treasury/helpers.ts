import type {
  ChequeDirection, ChequeStatus,
  TreasuryDirection, TreasuryMethod, TreasuryAccountType,
  BankAccountType,
} from '@/types/api';

export function chequeDirectionLabel(d: ChequeDirection): string {
  return d === 'received' ? 'دریافتی' : 'صادره';
}

export function chequeStatusLabel(s: ChequeStatus): string {
  const labels: Record<ChequeStatus, string> = {
    in_hand: 'در دست',
    deposited: 'سپرده‌شده',
    cleared: 'وصول شده',
    bounced: 'برگشتی',
    returned_to_payer: 'بازگردانده‌شده',
    drafted: 'پیش‌نویس',
    issued: 'صادرشده',
    paid: 'پرداخت‌شده',
    cancelled: 'لغوشده',
  };
  return labels[s] || s;
}

export function chequeStatusColor(s: ChequeStatus): 'success' | 'warning' | 'danger' | 'info' | 'default' {
  switch (s) {
    case 'cleared':
    case 'paid':
      return 'success';
    case 'bounced':
    case 'cancelled':
      return 'danger';
    case 'deposited':
    case 'issued':
      return 'info';
    case 'in_hand':
    case 'drafted':
      return 'warning';
    default:
      return 'default';
  }
}

export function treasuryDirectionLabel(d: TreasuryDirection): string {
  return d === 'in' ? 'دریافت' : 'پرداخت';
}

export function treasuryDirectionColor(d: TreasuryDirection): 'success' | 'danger' {
  return d === 'in' ? 'success' : 'danger';
}

export function treasuryMethodLabel(m: TreasuryMethod): string {
  const labels: Record<TreasuryMethod, string> = {
    cash: 'نقدی',
    transfer: 'حواله/کارت به کارت',
    card: 'کارتی',
    pos: 'POS',
    online: 'اینترنتی',
    cheque: 'چک',
    other: 'سایر',
  };
  return labels[m] || m;
}

export function accountTypeLabel(t: TreasuryAccountType): string {
  return t === 'cash_box' ? 'صندوق' : 'بانک';
}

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
export function formatMoney(amount: string | number): string {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  if (Number.isNaN(n)) return '0';
  return new Intl.NumberFormat('fa-IR').format(n);
}

export const treasuryAccountTypeLabel = accountTypeLabel;

// Cheque actions list based on direction + status
export type ChequeActionKey =
  | 'deposit' | 'clear' | 'bounce' | 'return-to-payer'
  | 'issue' | 'pay' | 'bounce-issued' | 'cancel';

export type ChequeActionDef = {
  key: ChequeActionKey;
  label: string;
  variant: 'primary' | 'success' | 'danger' | 'warning' | 'ghost';
};

export function getChequeActions(
  direction: import('@/types/api').ChequeDirection,
  status: import('@/types/api').ChequeStatus
): ChequeActionDef[] {
  if (direction === 'received') {
    if (status === 'in_hand') {
      return [
        { key: 'deposit', label: 'سپرده به بانک', variant: 'primary' },
        { key: 'clear', label: 'وصول مستقیم', variant: 'success' },
        { key: 'return-to-payer', label: 'بازگرداندن', variant: 'ghost' },
      ];
    }
    if (status === 'deposited') {
      return [
        { key: 'clear', label: 'تأیید وصول', variant: 'success' },
        { key: 'bounce', label: 'برگشت چک', variant: 'danger' },
      ];
    }
    return [];
  }
  // issued
  if (status === 'drafted') {
    return [
      { key: 'issue', label: 'صدور (تحویل)', variant: 'primary' },
      { key: 'cancel', label: 'ابطال', variant: 'ghost' },
    ];
  }
  if (status === 'issued') {
    return [
      { key: 'pay', label: 'تأیید پرداخت', variant: 'success' },
      { key: 'bounce-issued', label: 'برگشت چک', variant: 'danger' },
    ];
  }
  return [];
}
