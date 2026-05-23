import { Badge } from '@/components/ui';
import type { TreasuryMethod } from '@/types/api';
import { treasuryMethodLabel } from '../helpers';

export function TreasuryMethodBadge({ method, size = 'sm' }: { method: TreasuryMethod; size?: 'sm' | 'md' }) {
  return <Badge variant="default" size={size}>{treasuryMethodLabel(method)}</Badge>;
}
