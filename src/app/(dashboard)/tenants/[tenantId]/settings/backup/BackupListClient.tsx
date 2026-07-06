'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Download, Mail, RotateCcw, Trash2, CheckCircle2,
  AlertCircle, Loader2, Clock, FileJson, FileCode,
} from 'lucide-react';
import { Card, CardContent, Badge, Button, Alert } from '@/components/ui';
import { deleteBackupAction, sendEmailAction, restoreBackupAction } from '@/features/backup/actions';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';
import type { TenantBackup } from '@/types/api';

type Props = {
  tenantId: string;
  initialData: { data: TenantBackup[]; total: number; page: number; per_page: number };
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  completed: <CheckCircle2 size={15} className="text-[var(--brand-success)]" />,
  failed: <AlertCircle size={15} className="text-[var(--brand-danger)]" />,
  running: <Loader2 size={15} className="animate-spin text-blue-500" />,
  pending: <Clock size={15} className="text-[var(--text-muted)]" />,
};

const STATUS_LABEL: Record<string, string> = {
  completed: 'تکمیل', failed: 'خطا', running: 'در حال اجرا', pending: 'در انتظار',
};

function formatSize(bytes: number): string {
  if (bytes === 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function BackupListClient({ tenantId, initialData }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [emailModal, setEmailModal] = useState<string | null>(null); // backup id
  const [emailTo, setEmailTo] = useState('');
  const [restoreModal, setRestoreModal] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [restoreResult, setRestoreResult] = useState<{ tenantId: string; name: string } | null>(null);

  const backups = initialData.data;

  async function onDelete(id: string) {
    if (!await confirmAction('پشتیبان حذف شود؟ فایل از سرور پاک می‌شود.')) return;
    setActionError(null);
    startTransition(async () => {
      const r = await deleteBackupAction(tenantId, id);
      if (r.status === 'error') setActionError(r.message);
      else router.refresh();
    });
  }

  function onSendEmail(id: string) {
    if (!emailTo.trim()) return;
    setActionError(null);
    startTransition(async () => {
      const r = await sendEmailAction(tenantId, id, emailTo);
      if (r.status === 'error') setActionError(r.message);
      else { setEmailModal(null); setEmailTo(''); }
    });
  }

  function onRestore(id: string) {
    if (!newName.trim()) return;
    setActionError(null);
    startTransition(async () => {
      const r = await restoreBackupAction(tenantId, id, newName);
      if (r.status === 'error') { setActionError(r.message); return; }
      setRestoreModal(null);
      setRestoreResult({ tenantId: r.data.new_tenant_id, name: r.data.new_tenant_name });
    });
  }

  if (backups.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-[var(--text-muted)]">
          هنوز پشتیبانی تهیه نشده است. از دکمه «تهیه پشتیبان» استفاده کنید.
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {restoreResult && (
        <Alert variant="success">
          <p className="font-semibold">بازیابی موفق!</p>
          <p className="text-sm mt-1">
            شرکت جدید «{restoreResult.name}» ایجاد شد.{' '}
            <a href={`/tenants/${restoreResult.tenantId}`}
              className="underline font-medium">ورود به شرکت ←</a>
          </p>
        </Alert>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-[var(--text-muted)] border-b border-[var(--border-primary)]">
                  <th className="text-right py-3 px-4">وضعیت</th>
                  <th className="text-right py-3 px-4">فرمت</th>
                  <th className="text-right py-3 px-4">حجم</th>
                  <th className="text-right py-3 px-4">تاریخ</th>
                  <th className="text-right py-3 px-4">انقضا</th>
                  <th className="py-3 px-4"></th>
                </tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.id} className="border-b border-[var(--border-secondary)] hover:bg-[var(--bg-secondary)]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {STATUS_ICON[b.status]}
                        <span className={b.status === 'failed' ? 'text-[var(--brand-danger)]' : ''}>
                          {STATUS_LABEL[b.status]}
                        </span>
                        {b.is_scheduled && (
                          <Badge variant="default" size="sm">خودکار</Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-xs">
                        {b.format === 'json'
                          ? <FileJson size={13} className="text-blue-500" />
                          : <FileCode size={13} className="text-orange-500" />}
                        {b.format.toUpperCase()}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">{formatSize(b.file_size_bytes)}</td>
                    <td className="py-3 px-4 text-xs">
                      {formatIsoDateTimeJalali(b.created_at)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {b.expires_at
                        ? formatIsoJalali(b.expires_at.slice(0, 10))
                        : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 justify-end">
                        {b.status === 'completed' && (
                          <>
                            <a
                              href={`/api/backup/${b.id}/download?tenantId=${tenantId}`}
                              className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                              title="دانلود"
                            >
                              <Download size={15} />
                            </a>
                            <button
                              onClick={() => { setEmailModal(b.id); setEmailTo(''); }}
                              className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                              title="ارسال به ایمیل"
                            >
                              <Mail size={15} />
                            </button>
                            {b.format === 'json' && (
                              <button
                                onClick={() => { setRestoreModal(b.id); setNewName(''); }}
                                className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-blue-500 hover:text-blue-600 transition-colors"
                                title="بازیابی به شرکت جدید"
                              >
                                <RotateCcw size={15} />
                              </button>
                            )}
                          </>
                        )}
                        <button
                          onClick={() => onDelete(b.id)}
                          disabled={pending}
                          className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--brand-danger)] transition-colors"
                          title="حذف"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Email Modal */}
      {emailModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-primary)] rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg">ارسال به ایمیل</h3>
            <input
              type="email" value={emailTo} onChange={e => setEmailTo(e.target.value)}
              placeholder="email@example.com" dir="ltr" autoFocus
              className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] focus:outline-none"
            />
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setEmailModal(null)}>انصراف</Button>
              <Button onClick={() => onSendEmail(emailModal)} loading={pending}
                iconStart={<Mail size={14} />}>ارسال</Button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Modal */}
      {restoreModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-primary)] rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <RotateCcw size={18} className="text-blue-500" /> بازیابی به شرکت جدید
            </h3>
            <Alert variant="info">
              <p className="text-sm">شرکت فعلی دست‌نخورده می‌ماند. یک شرکت جدید با داده‌های backup ساخته می‌شود.</p>
            </Alert>
            <div>
              <label className="text-xs text-[var(--text-muted)] block mb-1">نام شرکت جدید</label>
              <input
                type="text" value={newName} onChange={e => setNewName(e.target.value)}
                placeholder="مثال: شرکت پشتیبان ۱۴۰۳" autoFocus
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] focus:outline-none"
              />
            </div>
            {actionError && <Alert variant="danger">{actionError}</Alert>}
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setRestoreModal(null)}>انصراف</Button>
              <Button onClick={() => onRestore(restoreModal)} loading={pending}>
                شروع بازیابی
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
