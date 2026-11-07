// نگهبان صفحه‌های یک بخش: بی‌دسترسی ← پیام روشن به‌جای صفحه‌ی نیمه‌کاره یا پیام گمراه‌کننده
import { ShieldOff } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { loadPermissions } from './guard';
import { hasAnyPerm, hasModuleAccess } from '../lib/modulePerms';

type Props = {
  tenantId: string;
  children: React.ReactNode;
  /** دسترسی بر اساس پیشوند مجوزهای ماژول */
  moduleCode?: string;
  /** دسترسی به دست کم یکی از چند ماژول هم مسیر */
  moduleCodes?: string[];
  /** یا دست‌کم یکی از این مجوزها («a|b») */
  perm?: string;
  /** فقط مالک شرکت */
  ownerOnly?: boolean;
};

export async function SectionGuard({ tenantId, children, moduleCode, moduleCodes, perm, ownerOnly }: Props) {
  const p = await loadPermissions(tenantId);
  const access = { permissions: p.permissions, isOwner: p.isOwner };
  const requestedModules = moduleCodes ?? (moduleCode ? [moduleCode] : []);
  const hasRequestedModule = requestedModules.length === 0 || requestedModules.some((code) => hasModuleAccess(access, code));
  const ok = ownerOnly ? p.isOwner : hasRequestedModule && hasAnyPerm(access, perm);
  if (ok) return <>{children}</>;
  return (
    <div className="mx-auto max-w-xl py-16">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <ShieldOff size={28} className="text-[var(--text-tertiary)]" />
          <h1 className="text-base font-semibold">به این بخش دسترسی ندارید</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {ownerOnly ? 'این بخش فقط برای مالک شرکت است.' : 'نقش شما دسترسی به این بخش را ندارد. برای دریافت دسترسی با مالک یا مدیر شرکت تماس بگیرید.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
