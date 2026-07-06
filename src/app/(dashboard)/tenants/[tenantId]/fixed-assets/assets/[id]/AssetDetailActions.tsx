'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, X as XIcon, Save, Activity, Trash2 } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import {
  updateAssetAction, changeAssetStatusAction, deleteAssetAction,
} from '@/features/fixedassets/actions';
import type { Asset, AssetStatus } from '@/features/fixedassets/types';

type Props = {
  tenantId: string;
  asset: Asset;
};

const STATUS_OPTIONS: { value: AssetStatus; label: string }[] = [
  { value: 'active',       label: 'فعال' },
  { value: 'under_repair', label: 'در حال تعمیر' },
  { value: 'idle',         label: 'متوقف' },
];

export function AssetDetailActions({ tenantId, asset }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<'idle' | 'edit' | 'status'>('idle');
  const [pending, startTransition] = useTransition();

  // edit fields (فقط فیلدهای غیرمالی)
  const [name, setName] = useState(asset.name);
  const [description, setDescription] = useState(asset.description);
  const [serialNo, setSerialNo] = useState(asset.serial_no);
  const [location, setLocation] = useState(asset.location);
  const [error, setError] = useState<string | null>(null);

  // status change
  const [newStatus, setNewStatus] = useState<AssetStatus>(asset.status);

  const canEdit = asset.status !== 'disposed' && asset.status !== 'written_off';
  const canChangeStatus = canEdit;
  const canDelete = Number(asset.accumulated_depreciation) === 0 && asset.status !== 'disposed';

  function onSaveEdit() {
    setError(null);
    if (!name.trim()) {
      setError('نام دارایی الزامی است');
      return;
    }
    startTransition(async () => {
      const r = await updateAssetAction(tenantId, asset.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        serial_no: serialNo.trim() || undefined,
        location: location.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setMode('idle');
      router.refresh();
    });
  }

  function onChangeStatus() {
    setError(null);
    startTransition(async () => {
      const r = await changeAssetStatusAction(tenantId, asset.id, newStatus);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setMode('idle');
      router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction(`دارایی «${asset.name}» حذف شود؟`)) return;
    startTransition(async () => {
      const r = await deleteAssetAction(tenantId, asset.id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/assets`);
    });
  }

  if (mode === 'idle') {
    return (
      <div className="flex gap-2 flex-wrap">
        {canEdit && (
          <Button variant="outline" size="sm" onClick={() => setMode('edit')} iconStart={<Pencil size={13} />}>
            ویرایش
          </Button>
        )}
        {canChangeStatus && (
          <Button variant="outline" size="sm" onClick={() => setMode('status')} iconStart={<Activity size={13} />}>
            تغییر وضعیت
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
            حذف
          </Button>
        )}
      </div>
    );
  }

  if (mode === 'status') {
    return (
      <Card className="w-full md:w-[360px]">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">تغییر وضعیت دارایی</h3>
            <button onClick={() => setMode('idle')} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
              <XIcon size={16} />
            </button>
          </div>
          <p className="text-xs text-[var(--text-tertiary)]">
            * برای واگذاری دارایی، از مسیر «واگذاری» استفاده کنید (در Session C اضافه می‌شود).
          </p>
          <FormField label="وضعیت جدید">
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as AssetStatus)}
              className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </FormField>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setMode('idle')} disabled={pending}>انصراف</Button>
            <Button size="sm" onClick={onChangeStatus} loading={pending} iconStart={<Save size={13} />}>
              ذخیره
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // mode === 'edit'
  return (
    <Card className="w-full md:w-[480px]">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">ویرایش دارایی</h3>
          <button onClick={() => setMode('idle')} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
            <XIcon size={16} />
          </button>
        </div>
        <p className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-secondary)] rounded p-2">
          * فیلدهای مالی (بهای تمام‌شده، عمر مفید، روش استهلاک) پس از ثبت قابل ویرایش نیستند.
        </p>
        <FormField label="نام دارایی" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label="شماره سریال">
          <Input value={serialNo} onChange={(e) => setSerialNo(e.target.value)} dir="ltr" />
        </FormField>
        <FormField label="محل استقرار">
          <Input value={location} onChange={(e) => setLocation(e.target.value)} />
        </FormField>
        <FormField label="توضیحات">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} />
        </FormField>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setMode('idle')} disabled={pending}>انصراف</Button>
          <Button size="sm" onClick={onSaveEdit} loading={pending} iconStart={<Save size={13} />}>
            ذخیره
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
