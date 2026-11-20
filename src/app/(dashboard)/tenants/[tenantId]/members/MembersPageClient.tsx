'use client';

import { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Card, CardContent, CardHeader, CardTitle, Avatar, Badge, Button, Alert,
} from '@/components/ui';
import { Shield, Copy, Check, XCircle, Mail, Phone, Clock, RefreshCw } from 'lucide-react';
import { formatDate, formatPhone, cn } from '@/lib/utils';
import { AssignRolesDialog } from '@/features/rbac/components/AssignRolesDialog';
import { RoleBadge } from '@/features/rbac/components/RoleBadge';
import { getMemberRolesAction } from '@/features/rbac/actions';
import { revokeInvitationAction } from '@/features/tenant/actions';
import { resendInvitationAction } from '@/features/tenant/actions/membership';
import type { Role, TenantInvitation } from '@/types/api';

type Member = {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  avatar_url: string | null;
  is_owner: boolean;
  is_active: boolean;
  joined_at: string;
};

type Props = {
  tenantId: string;
  members: Member[];
  isOwner: boolean;
  /** تغییر نقش اعضا (مالک یا دارنده‌ی tenant:role:assign) */
  canAssign?: boolean;
  canManageCompanies: boolean;
  invitations?: TenantInvitation[];
};

/**
 * MembersPageClient — لیست اعضای شرکت + دکمه مدیریت نقش
 *
 * برای هر عضو، نقش‌های فعلی به‌صورت inline نمایش داده می‌شود (lazy load).
 * مالک شرکت می‌تواند نقش‌های هر عضو را تغییر دهد.
 */
export function MembersPageClient({ tenantId, members, isOwner, canManageCompanies, canAssign = isOwner, invitations = [] }: Props) {
  const router = useRouter();
  // memberId → roles map (lazy loaded)
  const [memberRoles, setMemberRoles] = useState<Record<string, Role[]>>({});
  const [activeMember, setActiveMember] = useState<Member | null>(null);

  // دعوت‌های باز (نه پذیرفته‌شده، نه لغوشده) — منقضی‌شده‌ها هم با امکان ارسال دوباره
  const pending = invitations.filter((i) => !i.accepted_at && !i.revoked_at);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [, startRevoke] = useTransition();
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [resentId, setResentId] = useState<string | null>(null);
  const resend = (inv: TenantInvitation) => {
    setRevokeError(null);
    setResendingId(inv.id);
    startRevoke(async () => {
      const res = await resendInvitationAction(tenantId, inv.id);
      setResendingId(null);
      if (res.status === 'error') return setRevokeError(res.message ?? 'خطا در ارسال دوباره‌ی دعوت');
      setResentId(inv.id);
      router.refresh();
    });
  };

  const copyLink = async (inv: TenantInvitation) => {
    if (!inv.accept_path) return;
    const link = `${window.location.origin}${inv.accept_path}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId((c) => (c === inv.id ? null : c)), 2000);
  };

  const revoke = (inv: TenantInvitation) => {
    setRevokeError(null);
    setRevokingId(inv.id);
    startRevoke(async () => {
      const res = await revokeInvitationAction(tenantId, inv.id);
      setRevokingId(null);
      if (res.status === 'error') {
        setRevokeError(res.message ?? 'خطا در لغو دعوت‌نامه');
        return;
      }
      router.refresh();
    });
  };

  // Bulk-load roles for all members on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // load roles for each member in parallel
      const promises = members.map(async (m) => {
        const result = await getMemberRolesAction(tenantId, m.id);
        if (result.status === 'success') {
          return { id: m.id, roles: result.data.roles };
        }
        return { id: m.id, roles: [] as Role[] };
      });
      const results = await Promise.all(promises);
      if (cancelled) return;
      const map: Record<string, Role[]> = {};
      for (const r of results) map[r.id] = r.roles;
      setMemberRoles(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [tenantId, members]);

  return (
    <>
      {pending.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{`دعوت‌های در انتظار (${pending.length})`}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {revokeError && (
              <div className="px-6 pt-4">
                <Alert variant="danger">{revokeError}</Alert>
              </div>
            )}
            <ul className="divide-y divide-[var(--border-primary)]">
              {pending.map((inv) => {
                const target = inv.email || inv.phone || '';
                const isEmail = !!inv.email;
                return (
                  <li key={inv.id} className="px-6 py-4 flex items-center gap-4 flex-wrap">
                    <div className="w-9 h-9 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-tertiary)] shrink-0">
                      {isEmail ? <Mail size={16} /> : <Phone size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {inv.full_name || 'کاربر دعوت‌شده'}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)] ltr-content tabular-nums truncate">
                        {isEmail ? target : formatPhone(target)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {new Date(inv.expires_at) < new Date() ? (
                        <Badge variant="danger" size="sm">منقضی شده</Badge>
                      ) : (
                        <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                          <Clock size={12} /> انقضا {formatDate(inv.expires_at)}
                        </span>
                      )}
                      {resentId === inv.id && <span className="text-xs text-[var(--success)]">دوباره ارسال شد</span>}
                      {inv.accept_path && new Date(inv.expires_at) >= new Date() && (
                        <Button
                          variant="outline"
                          size="sm"
                          iconStart={copiedId === inv.id ? <Check size={12} /> : <Copy size={12} />}
                          onClick={() => copyLink(inv)}
                        >
                          {copiedId === inv.id ? 'کپی شد' : 'کپی لینک'}
                        </Button>
                      )}
                      {canAssign && (
                        <Button variant="outline" size="sm" iconStart={<RefreshCw size={12} />} onClick={() => resend(inv)} loading={resendingId === inv.id}>
                          ارسال دوباره
                        </Button>
                      )}
                      {canAssign && (
                        <Button
                          variant="ghost"
                          size="sm"
                          iconStart={<XCircle size={12} />}
                          onClick={() => revoke(inv)}
                          loading={revokingId === inv.id}
                        >
                          لغو
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{`${members.length} عضو`}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-[var(--border-primary)]">
            {members.map((m) => {
              const roles = memberRoles[m.id] ?? [];
              return (
                <li key={m.id} className="px-6 py-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <Avatar name={m.full_name} src={m.avatar_url} size={40} />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {m.full_name}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)] ltr-content tabular-nums">
                        {formatPhone(m.phone)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {m.is_owner && <Badge variant="info">مالک</Badge>}
                      {!m.is_active && <Badge variant="warning">غیرفعال</Badge>}
                      <span className="text-xs text-[var(--text-tertiary)] hidden sm:inline">
                        عضو از {formatDate(m.joined_at)}
                      </span>
                      {canManageCompanies && !m.is_owner && (
                        <Link
                          href={`/tenants/${tenantId}/members/${m.id}#company-access`}
                          className="rounded-md border border-[var(--border-primary)] px-3 py-1.5 text-sm hover:bg-[var(--bg-tertiary)]"
                        >
                          دسترسی شرکت‌ها
                        </Link>
                      )}
                      {canAssign && !m.is_owner && (
                        <Button
                          variant="outline"
                          size="sm"
                          iconStart={<Shield size={12} />}
                          onClick={() => setActiveMember(m)}
                        >
                          نقش‌ها
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Inline role badges */}
                  {roles.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 ps-14">
                      {roles.map((r) => (
                        <RoleBadge key={r.id} role={r} />
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {activeMember && (
        <AssignRolesDialog
          tenantId={tenantId}
          memberId={activeMember.id}
          memberName={activeMember.full_name}
          onClose={() => setActiveMember(null)}
        />
      )}
    </>
  );
}
