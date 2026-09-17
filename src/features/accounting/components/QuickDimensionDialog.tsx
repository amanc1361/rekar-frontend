'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Button, FormField, Input, Select } from '@/components/ui';
import { createFloatingSubDirectAction } from '@/features/accounting/actions';
import type { EnsuredSub } from '@/features/accounting/actions';
import type { DimensionType } from '@/types/api';

type Props = {
  tenantId: string;
  open: boolean;
  /** انواع تفصیلی مجاز برای این حساب */
  dimensionTypes: DimensionType[];
  /** نوع از پیش انتخاب‌شده (وقتی کاربر داخل یک نوع جستجو می‌کرد) */
  presetTypeId?: string;
  /** متنی که کاربر تایپ کرده بود و نتیجه نداشت */
  initialName?: string;
  onClose: () => void;
  onCreated: (sub: EnsuredSub, typeId: string) => void;
};

/**
 * QuickDimensionDialog — ساخت تفصیلی بدون ترک فرم سند.
 *
 * تفصیلی‌ها (مشتری، تأمین‌کننده، پروژه، مرکز هزینه) بیشتر از حساب‌ها ساخته
 * می‌شوند — هر مشتری جدید یک تفصیلی است. رها کردن فرم برای ساختش یعنی
 * از دست دادن ردیف‌های زده‌شده.
 *
 * کد اختیاری است: اگر خالی بماند سرور خودش تولید می‌کند، که برای اکثر
 * موارد کافی است و یک فیلد کمتر برای پر کردن.
 */
export function QuickDimensionDialog({
  tenantId, open, dimensionTypes, presetTypeId, initialName = '', onClose, onCreated,
}: Props) {
  const [typeId, setTypeId] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setError(null);
    setTypeId(presetTypeId || dimensionTypes[0]?.id || '');
    setTimeout(() => nameRef.current?.focus(), 60);
  }, [open, initialName, presetTypeId, dimensionTypes]);

  const submit = async () => {
    const n = name.trim();
    if (!n) { setError('نام تفصیلی را وارد کنید'); nameRef.current?.focus(); return; }
    if (!typeId) { setError('نوع تفصیلی را انتخاب کنید'); return; }

    setSaving(true);
    setError(null);
    try {
      const r = await createFloatingSubDirectAction(tenantId, {
        dimension_type_id: typeId,
        name: n,
      });
      if (r.status === 'success') {
        onCreated(r.data, typeId);
        onClose();
      } else {
        setError(r.message);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="ساخت تفصیلی جدید"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-primary)] p-5 shadow-xl">
        <h2 className="mb-1 text-lg font-semibold text-[var(--text-primary)]">تفصیلی جدید</h2>
        <p className="mb-4 text-sm text-[var(--text-secondary)]">
          ساخته می‌شود و مستقیم در همین ردیف سند قرار می‌گیرد.
        </p>

        <div className="space-y-4">
          <FormField label="نام" required htmlFor="qd_name">
            <Input
              id="qd_name"
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً فروشگاه احمدی"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
            />
          </FormField>

          <div>
            <FormField label="نوع تفصیلی" required htmlFor="qd_type">
              <Select
                id="qd_type"
                value={typeId}
                onChange={(e) => setTypeId(e.target.value)}
                disabled={dimensionTypes.length <= 1}
              >
                {dimensionTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </Select>
            </FormField>

          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          <div className="flex gap-2">
            <Button onClick={submit} loading={saving} className="flex-1">
              ساخت و انتخاب
            </Button>
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
