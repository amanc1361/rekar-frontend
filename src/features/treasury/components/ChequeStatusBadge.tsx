import { Badge } from '@/components/ui';
import type { ChequeStatus } from '@/types/api';
import { chequeStatusLabel, chequeStatusColor } from '../helpers';

export function ChequeStatusBadge({ status, size = 'sm' }: { status: ChequeStatus; size?: 'sm' | 'md' }) {
  return (
    <Badge variant={chequeStatusColor(status)} size={size}>
      {chequeStatusLabel(status)}
    </Badge>
  );
}
