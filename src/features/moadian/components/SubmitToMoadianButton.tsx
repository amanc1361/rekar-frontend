'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Send, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { Button, Badge, Alert } from '@/components/ui';
import {
  submitSalesDocAction, getSubmissionBySalesDocAction,
} from '@/features/moadian/actions';
import { moadianStatusLabel, moadianStatusColor } from '@/features/moadian/helpers';
import type { MoadianSubmission } from '@/types/api';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

type Props = {
  tenantId: string;
  salesDocId: string;
};

export function SubmitToMoadianButton({ tenantId, salesDocId }: Props) {
  const router = useRouter();
  const perms = usePermissions();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<MoadianSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const canRead = perms.can('moadian:submit:read');

  useEffect(() => {
    if (!canRead) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const r = await getSubmissionBySalesDocAction(tenantId, salesDocId);
      if (!cancelled) {
        if (r.status === 'success') setSubmission(r.data);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [tenantId, salesDocId, canRead]);

  // If user can't even read submissions, hide the widget entirely
  if (!canRead) return null;

  async function onSubmit() {
    setError(null);
    if (!await confirmAction('این صورتحساب به سامانه مؤدیان ارسال شود؟')) return;
    startTransition(async () => {
      const r = await submitSalesDocAction(tenantId, salesDocId);
      if (r.status === 'error') setError(r.message);
      else {
        setSubmission(r.data);
        router.refresh();
      }
    });
  }

  if (loading) {
    return (
      <div className="p-4 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <div className="text-sm text-[var(--text-muted)] animate-pulse">در حال بارگذاری…</div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          {submission?.status === 'accepted' ? (
            <CheckCircle2 size={16} className="text-[var(--brand-success)]" />
          ) : (
            <AlertCircle size={16} className="text-[var(--text-muted)]" />
          )}
          سامانه مؤدیان
        </h3>
        {submission && (
          <Badge variant={moadianStatusColor(submission.status)} size="sm">
            {moadianStatusLabel(submission.status)}
          </Badge>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {!submission ? (
        <>
          <p className="text-xs text-[var(--text-muted)]">
            این صورتحساب هنوز به سامانه مالیاتی ارسال نشده است.
          </p>
          {perms.can('moadian:submit:create') ? (
            <Button
              iconStart={<Send size={14} />}
              onClick={onSubmit}
              loading={pending}
              size="sm"
            >
              ارسال به سامانه
            </Button>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              دسترسی ارسال ندارید
            </p>
          )}
        </>
      ) : (
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">INO:</span>
            <span className="font-mono" dir="ltr">{submission.ino}</span>
          </div>
          {submission.reference_number && (
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">شماره مرجع:</span>
              <span className="font-mono" dir="ltr">{submission.reference_number}</span>
            </div>
          )}
          {submission.irtaxid && (
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">IRTAXID:</span>
              <span className="font-mono" dir="ltr">{submission.irtaxid}</span>
            </div>
          )}
          {submission.error_message && (
            <Alert variant="danger" className="text-xs">{submission.error_message}</Alert>
          )}
          <div className="flex gap-2 pt-2 border-t border-[var(--border-secondary)]">
            <Link href={`/tenants/${tenantId}/sales/moadian/${submission.id}`}>
              <Button variant="ghost" size="sm">جزئیات</Button>
            </Link>
            {(submission.status === 'error' || submission.status === 'rejected') && perms.can('moadian:submit:create') && (
              <Button
                size="sm"
                variant="outline"
                iconStart={<RefreshCw size={12} />}
                onClick={onSubmit}
                loading={pending}
              >
                ارسال مجدد
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
