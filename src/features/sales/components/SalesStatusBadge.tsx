'use client';

import { Badge } from '@/components/ui';
import { SALES_STATUS_LABELS } from '../helpers';
import type { SalesDocStatus } from '@/types/api';

export function SalesStatusBadge({ status }: { status: SalesDocStatus }) {
  const s = SALES_STATUS_LABELS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
