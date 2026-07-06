'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CreditCard, Plus, ArrowRight, Edit2, Trash2, Power,
  Landmark, FileText,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { deleteDeviceAction, updateDeviceAction } from '@/features/pos/actions';
import type { POSDevice } from '@/features/pos/api';

type Props = {
  tenantId: string;
  initialDevices: POSDevice[];
};

export function DevicesListClient({ tenantId, initialDevices }: Props) {
  const router = useRouter();
  const [devices, setDevices] = useState(initialDevices);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`دستگاه «${name}» حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteDeviceAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setDevices((cur) => cur.filter((d) => d.id !== id));
    });
  };

  const handleToggleActive = (d: POSDevice) => {
    setError(null);
    startTransition(async () => {
      const r = await updateDeviceAction(tenantId, d.id, {
        name: d.name,
        terminal_id: d.terminal_id,
        merchant_id: d.merchant_id,
        bank_name: d.bank_name,
        bank_account_id: d.bank_account_id,
        receivable_account_id: d.receivable_account_id,
        is_active: !d.is_active,
        notes: d.notes,
      });
      if (r.status === 'error') { setError(r.message); return; }
      setDevices((cur) => cur.map((x) => x.id === d.id ? r.data : x));
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            دستگاه‌های POS
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت دستگاه‌های کارت‌خوان و حساب‌های متصل
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="pos-devices" />
          <Link href={`/tenants/${tenantId}/treasury/pos`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/pos/devices/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>دستگاه جدید</Button>
          </Link>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {devices.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <CreditCard size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <h3 className="font-semibold mb-1">دستگاهی تعریف نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              ابتدا یک دستگاه POS تعریف کنید و حساب بانکی مقصد را به آن متصل کنید
            </p>
            <Link href={`/tenants/${tenantId}/treasury/pos/devices/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>اولین دستگاه</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {devices.map((d) => (
            <Card key={d.id} className={!d.is_active ? 'opacity-60' : ''}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className={`p-2 rounded-md shrink-0 ${
                      d.is_active
                        ? 'bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)]'
                    }`}>
                      <CreditCard size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-sm">{d.name}</h3>
                      {d.bank_name && (
                        <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{d.bank_name}</p>
                      )}
                    </div>
                  </div>
                  <Badge variant={d.is_active ? 'success' : 'default'}>
                    {d.is_active ? 'فعال' : 'غیرفعال'}
                  </Badge>
                </div>

                {/* Details */}
                <div className="space-y-1.5 text-xs">
                  {d.terminal_id && (
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span className="text-[var(--text-tertiary)]">شناسه دستگاه:</span>
                      <span className="tabular-nums" dir="ltr">{d.terminal_id}</span>
                    </div>
                  )}
                  {d.merchant_id && (
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span className="text-[var(--text-tertiary)]">شناسه پذیرنده:</span>
                      <span className="tabular-nums" dir="ltr">{d.merchant_id}</span>
                    </div>
                  )}
                  <div className="flex items-start gap-2">
                    <Landmark size={11} className="text-[var(--text-tertiary)] mt-0.5 shrink-0" />
                    <span className="text-[var(--text-secondary)]">{d.bank_account_name || '—'}</span>
                  </div>
                  {d.receivable_account_name && (
                    <div className="flex items-start gap-2">
                      <FileText size={11} className="text-[var(--text-tertiary)] mt-0.5 shrink-0" />
                      <span className="text-[var(--text-secondary)]">{d.receivable_account_name}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 pt-2 border-t border-[var(--border-primary)]">
                  <button
                    type="button" title={d.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                    onClick={() => handleToggleActive(d)} disabled={pending}
                    className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)]"
                  >
                    <Power size={12} />
                  </button>
                  <div className="flex-1" />
                  <Link href={`/tenants/${tenantId}/treasury/pos/devices/${d.id}/edit`}>
                    <Button variant="ghost" size="sm" iconStart={<Edit2 size={11} />}>
                      ویرایش
                    </Button>
                  </Link>
                  <button
                    type="button" title="حذف"
                    onClick={() => handleDelete(d.id, d.name)} disabled={pending}
                    className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
