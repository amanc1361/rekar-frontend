'use client';

import type { ReactNode } from 'react';
import { usePermissions } from '../hooks/PermissionsContext';

type Props = {
  /** یک permission code خاص */
  permission?: string;
  /** یا چند permission - حالت AND یا OR */
  anyOf?: string[];
  allOf?: string[];
  /** یا کل یک ماژول */
  module?: string;
  /** اگر فقط برای owners */
  ownerOnly?: boolean;
  fallback?: ReactNode;
  children: ReactNode;
};

/**
 * <Permitted permission="sales:invoice:create">
 *   <Button>+ فاکتور جدید</Button>
 * </Permitted>
 */
export function Permitted({
  permission, anyOf, allOf, module, ownerOnly,
  fallback = null, children,
}: Props) {
  const perms = usePermissions();

  let allowed = true;

  if (ownerOnly) allowed = allowed && perms.isOwner;
  if (permission) allowed = allowed && perms.can(permission);
  if (anyOf && anyOf.length > 0) allowed = allowed && perms.canAny(anyOf);
  if (allOf && allOf.length > 0) allowed = allowed && perms.canAll(allOf);
  if (module) allowed = allowed && perms.canModule(module);

  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}
