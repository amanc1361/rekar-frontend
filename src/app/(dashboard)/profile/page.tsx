import type { Metadata } from 'next';
import { PROFILE_COPY } from '@/constants/app';
import { DashboardPageContainer } from '@/components/layout';
import { requireUser } from '@/lib/auth/session';
import {
  Card, CardHeader, CardTitle, CardDescription, CardContent, Avatar, Badge,
} from '@/components/ui';
import { formatDate, formatPhone } from '@/lib/utils';

export const metadata: Metadata = { title: PROFILE_COPY.title };

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <DashboardPageContainer>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{PROFILE_COPY.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {PROFILE_COPY.description}
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <Avatar name={user.full_name} src={user.avatar_url} size={64} />
              <div className="min-w-0 flex-1">
                <CardTitle>{user.full_name}</CardTitle>
                <CardDescription className="ltr-content tabular-nums">
                  {formatPhone(user.phone)}
                </CardDescription>
              </div>
              {user.is_verified ? (
                <Badge variant="success">{PROFILE_COPY.verified}</Badge>
              ) : (
                <Badge variant="warning">{PROFILE_COPY.unverified}</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ProfileRow label={PROFILE_COPY.email} value={user.email ?? PROFILE_COPY.missing} ltr={!!user.email} />
            <ProfileRow label={PROFILE_COPY.registeredAt} value={formatDate(user.created_at)} />
          </CardContent>
        </Card>
      </div>
    </DashboardPageContainer>
  );
}

function ProfileRow({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--border-primary)] last:border-0 pb-3 last:pb-0">
      <span className="text-sm text-[var(--text-tertiary)]">{label}</span>
      <span className={`text-sm text-[var(--text-primary)] font-medium${ltr ? ' ltr-content' : ''}`}>
        {value}
      </span>
    </div>
  );
}
