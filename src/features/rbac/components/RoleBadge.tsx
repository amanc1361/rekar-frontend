'use client';

import { Badge } from '@/components/ui';
import { getRoleDisplayName, SYSTEM_ROLE_LABELS } from '../helpers';
import type { Role } from '@/types/api';

type Props = {
  role: Role;
};

/**
 * RoleBadge — نمایش نقش با رنگ مناسب
 * owner = danger، admin = info، accountant = success، بقیه = default
 */
export function RoleBadge({ role }: Props) {
  const variant = pickVariant(role);
  return <Badge variant={variant}>{getRoleDisplayName(role)}</Badge>;
}

function pickVariant(role: Role): 'success' | 'danger' | 'info' | 'warning' | 'default' {
  if (!role.is_system) return 'info';
  switch (role.name) {
    case 'owner': return 'danger';
    case 'admin': return 'info';
    case 'accountant': return 'success';
    case 'viewer': return 'default';
    case 'member': return 'default';
    default: return 'default';
  }
}

// silence unused
const _ = SYSTEM_ROLE_LABELS;
