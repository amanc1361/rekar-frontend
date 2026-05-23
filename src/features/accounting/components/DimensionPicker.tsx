'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { listFloatingSubsAction, listDimensionTypesAction } from '../actions';
import type { DimensionType, FloatingSub } from '@/types/api';

export type DimensionValue = {
  dimension_type_id: string;
  dimension_type_code: string;
  dimension_type_name: string;
  floating_sub_id: string;
  floating_sub_code: string;
  floating_sub_name: string;
};

type Props = {
  tenantId: string;
  value: DimensionValue[];
  onChange: (dims: DimensionValue[]) => void;
  requiredDimensionCodes?: string[];
  allowedDimensionCodes?: string[];
};

/**
 * DimensionPicker — انتخاب چند بُعدی روی ردیف
 *
 * کاربر می‌تواند چند بُعد به ردیف اضافه کند (مشتری + مرکز هزینه + پروژه...)
 * نوع بُعد انتخاب می‌شود، سپس یکی از floating subs آن نوع
 *
 * required/allowed dimensions از سرفصل پاس داده می‌شود تا UI
 * فقط آن‌ها را اجازه دهد یا الزامی کند
 */
export function DimensionPicker({
  tenantId, value, onChange,
  requiredDimensionCodes = [],
  allowedDimensionCodes = [],
}: Props) {
  const [dimTypes, setDimTypes] = useState<DimensionType[]>([]);
  const [adding, setAdding] = useState(false);
  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [subs, setSubs] = useState<FloatingSub[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  // load dimension types once
  useEffect(() => {
    let cancelled = false;
    listDimensionTypesAction(tenantId).then((r) => {
      if (!cancelled && r.status === 'success') {
        setDimTypes(r.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tenantId]);

  // load subs when type changes
  useEffect(() => {
    if (!selectedTypeId) {
      setSubs([]);
      return;
    }
    setLoadingSubs(true);
    listFloatingSubsAction(tenantId, { dimension_type_id: selectedTypeId }).then((r) => {
      if (r.status === 'success') {
        setSubs(r.data);
      }
      setLoadingSubs(false);
    });
  }, [selectedTypeId, tenantId]);

  const handleAdd = (sub: FloatingSub) => {
    const dt = dimTypes.find((d) => d.id === selectedTypeId);
    if (!dt) return;

    onChange([
      ...value,
      {
        dimension_type_id: dt.id,
        dimension_type_code: dt.code,
        dimension_type_name: dt.name,
        floating_sub_id: sub.id,
        floating_sub_code: sub.code,
        floating_sub_name: sub.name,
      },
    ]);
    setAdding(false);
    setSelectedTypeId('');
  };

  const handleRemove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  // فیلتر انواع: حذف انواعی که قبلاً اضافه شده‌اند
  const usedTypeIds = new Set(value.map((v) => v.dimension_type_id));
  const availableTypes = dimTypes.filter((dt) => {
    if (usedTypeIds.has(dt.id)) return false;
    if (allowedDimensionCodes.length > 0 && !allowedDimensionCodes.includes(dt.code)) return false;
    return true;
  });

  // چک: ابعاد الزامی همه اضافه شده‌اند؟
  const usedCodes = new Set(value.map((v) => v.dimension_type_code));
  const missingRequired = requiredDimensionCodes.filter((code) => !usedCodes.has(code));

  return (
    <div className="space-y-1.5">
      {/* selected dimensions */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((dim, idx) => (
            <DimChip
              key={`${dim.dimension_type_id}-${dim.floating_sub_id}`}
              label={dim.floating_sub_name}
              onRemove={() => handleRemove(idx)}
            />
          ))}
        </div>
      )}

      {/* missing required warning */}
      {missingRequired.length > 0 && (
        <p className="text-xs text-[var(--danger)]">
          الزامی: {missingRequired.map((c) => dimTypes.find((d) => d.code === c)?.name ?? c).join(', ')}
        </p>
      )}

      {/* add UI */}
      {adding ? (
        <div className="space-y-2 p-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
          {!selectedTypeId ? (
            <>
              <div className="text-xs text-[var(--text-tertiary)]">انتخاب نوع تفصیلی:</div>
              <div className="flex flex-wrap gap-1.5">
                {availableTypes.length === 0 ? (
                  <span className="text-xs text-[var(--text-tertiary)]">
                    همه ابعاد مجاز اضافه شده‌اند
                  </span>
                ) : (
                  availableTypes.map((dt) => (
                    <button
                      key={dt.id}
                      type="button"
                      onClick={() => setSelectedTypeId(dt.id)}
                      className="px-2 h-7 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--interactive-hover)] text-[var(--text-primary)]"
                    >
                      {dt.name}
                    </button>
                  ))
                )}
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="px-2 h-7 text-xs rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  انصراف
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="text-xs text-[var(--text-tertiary)]">
                  انتخاب از: {dimTypes.find((d) => d.id === selectedTypeId)?.name}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTypeId('')}
                  className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  بازگشت
                </button>
              </div>
              {loadingSubs ? (
                <div className="text-xs text-[var(--text-tertiary)]">در حال بارگذاری...</div>
              ) : subs.length === 0 ? (
                <div className="text-xs text-[var(--text-tertiary)]">
                  ابتدا تفصیلی شناور برای این نوع تعریف کنید
                </div>
              ) : (
                <div className="max-h-32 overflow-y-auto space-y-0.5">
                  {subs.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleAdd(sub)}
                      className="w-full flex items-center gap-2 px-2 py-1 text-xs rounded hover:bg-[var(--interactive-hover)] text-start"
                    >
                      <span className="font-mono text-[var(--text-tertiary)] tabular-nums">
                        {sub.code}
                      </span>
                      <span className="text-[var(--text-primary)]">{sub.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          iconStart={<Plus size={12} />}
          onClick={() => setAdding(true)}
          disabled={availableTypes.length === 0}
        >
          افزودن تفصیلی
        </Button>
      )}
    </div>
  );
}

function DimChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 h-6 text-xs rounded bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="text-[var(--text-tertiary)] hover:text-[var(--danger)]"
        aria-label="حذف"
      >
        <X size={10} />
      </button>
    </span>
  );
}
