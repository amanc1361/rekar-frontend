'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Grid3x3, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui';
import { InviteMemberDialog } from '@/features/tenant/components/InviteMemberDialog';

type Props = {
  tenantId: string;
  isOwner: boolean;
};

export function MembersHeader({ tenantId, isOwner }: Props) {
  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">اعضای شرکت</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت کاربران، نقش‌ها و دسترسی‌ها
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/permission-matrix`}>
            <Button variant="outline" iconStart={<Grid3x3 size={14} />}>
              ماتریس دسترسی
            </Button>
          </Link>
          {isOwner && (
            <Button
              variant="primary"
              iconStart={<UserPlus size={14} />}
              onClick={() => setInviteOpen(true)}
            >
              دعوت کاربر
            </Button>
          )}
        </div>
      </div>

      <InviteMemberDialog
        tenantId={tenantId}
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
      />
    </>
  );
}
