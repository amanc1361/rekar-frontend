import type { AccountType } from '@/types/api';

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'asset', label: 'دارایی' },
  { value: 'liability', label: 'بدهی' },
  { value: 'equity', label: 'حقوق صاحبان سهام' },
  { value: 'revenue', label: 'درآمد' },
  { value: 'expense', label: 'هزینه' },
  { value: 'contra_asset', label: 'کاهنده دارایی' },
  { value: 'contra_revenue', label: 'کاهنده درآمد' },
];

export const ACCOUNT_TYPE_BADGES: Record<
  string,
  { label: string; variant: 'success' | 'danger' | 'info' | 'warning' | 'default' }
> = {
  asset: { label: 'دارایی', variant: 'info' },
  liability: { label: 'بدهی', variant: 'warning' },
  equity: { label: 'حقوق صاحبان', variant: 'default' },
  revenue: { label: 'درآمد', variant: 'success' },
  expense: { label: 'هزینه', variant: 'danger' },
  contra_asset: { label: 'کاهنده دارایی', variant: 'default' },
  contra_revenue: { label: 'کاهنده درآمد', variant: 'default' },
};
