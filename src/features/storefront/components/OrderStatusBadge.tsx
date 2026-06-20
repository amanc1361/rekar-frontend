import { Badge } from '@/components/ui/Badge';
import { ORDER_STATUS_LABELS } from '../helpers';
import type { CustomerOrderStatus } from '@/types/api';

type Props = {
  status: CustomerOrderStatus;
  size?: 'sm' | 'md';
};

export function OrderStatusBadge({ status, size = 'sm' }: Props) {
  const config = ORDER_STATUS_LABELS[status];
  if (!config) return null;
  return (
    <Badge variant={config.variant} size={size} dot>
      {config.label}
    </Badge>
  );
}
