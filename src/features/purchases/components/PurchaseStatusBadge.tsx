'use client';

import { Badge } from '@/components/ui';
import type { PurchaseDocStatus } from '@/types/api';
import { getPurchaseStatusLabel } from '../helpers';

type Props = {
  status: PurchaseDocStatus;
  size?: 'sm' | 'md';
};

const variants: Record<PurchaseDocStatus, 'default' | 'brand' | 'success' | 'warning' | 'danger'> = {
  draft:     'default',
  confirmed: 'success',
  invoiced:  'brand',
  voided:    'danger',
};

export function PurchaseStatusBadge({ status, size = 'md' }: Props) {
  return (
    <Badge variant={variants[status]} dot size={size}>
      {getPurchaseStatusLabel(status)}
    </Badge>
  );
}
