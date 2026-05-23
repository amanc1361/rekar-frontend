'use client';

import { Badge } from '@/components/ui';
import { DOC_STATUS_LABELS } from '../helpers';
import type { InvDocStatus } from '@/types/api';

export function DocStatusBadge({ status }: { status: InvDocStatus }) {
  const s = DOC_STATUS_LABELS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
