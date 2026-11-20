'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Grid3x3, UserPlus, Users, Infinity as InfinityIcon } from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { InviteMemberDialog } from '@/features/tenant/components/InviteMemberDialog';
import type { SeatUsage } from '@/types/api';

type Props = {
  tenantId: string;
  isOwner: boolean;
  seats: SeatUsage | null;
};

export function MembersHeader({ tenantId, isOwner, seats }: Props) {
  const [inviteOpen, setInviteOpen] = useState(false);

  const seatFull = seats != null && !seats.unlimited && !seats.available;

  return (
    <>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">اعضای شرکت</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            دعوت و تعریف کاربر برای همین شرکت انجام می‌شود. مالک می‌تواند از «دسترسی شرکت‌ها» کنار نام هر کاربر، شرکت‌های او را انتخاب کند.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {seats && (
            <Badge variant={seatFull ? 'warning' : 'default'}>
              {seats.unlimited ? (
                <span className="inline-flex items-center gap-1">
                  <InfinityIcon size={12} /> کاربر نامحدود
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users size={12} /> {toFa(seats.used)} از {toFa(seats.limit)} کاربر
                </span>
              )}
            </Badge>
          )}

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
              disabled={seatFull}
              title={seatFull ? 'سقف کاربران اشتراک شما پر شده است' : undefined}
            >
              دعوت کاربر
            </Button>
          )}
        </div>
      </div>

      {isOwner && seatFull && (
        <p className="text-xs text-[var(--warning,#b45309)]">
          به سقف کاربران اشتراک خود رسیده‌اید. برای افزودن کاربر بیشتر، اشتراک را ارتقا دهید.
        </p>
      )}

      {isOwner && (
        <InviteMemberDialog
          tenantId={tenantId}
          open={inviteOpen}
          onClose={() => setInviteOpen(false)}
        />
      )}
    </>
  );
}
