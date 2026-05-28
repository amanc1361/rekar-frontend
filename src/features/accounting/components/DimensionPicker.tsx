'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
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
  onSelectComplete?: () => void;
  requiredDimensionCodes?: string[];
  allowedDimensionCodes?: string[];
};

type DropdownPosition = {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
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
  onSelectComplete,
  requiredDimensionCodes = [],
  allowedDimensionCodes = [],
}: Props) {
  const [dimTypes, setDimTypes] = useState<DimensionType[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [subs, setSubs] = useState<FloatingSub[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updateDropdownPosition = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const viewportPadding = 12;
    const preferredWidth = Math.max(rect.width, 320);
    const width = Math.min(preferredWidth, window.innerWidth - viewportPadding * 2);
    const left = Math.min(
      Math.max(viewportPadding, rect.right - width),
      window.innerWidth - width - viewportPadding
    );
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const openAbove = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(380, Math.max(160, openAbove ? spaceAbove : spaceBelow));

    setDropdownPosition({
      top: openAbove ? undefined : rect.bottom + 4,
      bottom: openAbove ? window.innerHeight - rect.top + 4 : undefined,
      left,
      width,
      maxHeight,
    });
  }, []);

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

  useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();
    window.setTimeout(() => popoverRef.current?.focus(), 0);

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
      setSelectedTypeId('');
    };
    const reposition = () => updateDropdownPosition();

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [isOpen, updateDropdownPosition]);

  // load subs when type changes
  const [subSearch, setSubSearch] = useState('');
  const subSearchDebounce = useRef<number | null>(null);

  // Global search mode: search across ALL dimension types at once
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalSubs, setGlobalSubs] = useState<FloatingSub[]>([]);
  const [globalLoading, setGlobalLoading] = useState(false);
  const globalDebounce = useRef<number | null>(null);
  const inGlobalMode = !selectedTypeId && globalSearch.trim().length > 0;

  // global search effect
  useEffect(() => {
    if (selectedTypeId) return;
    if (!globalSearch.trim()) {
      setGlobalSubs([]);
      return;
    }
    setGlobalLoading(true);
    if (globalDebounce.current) window.clearTimeout(globalDebounce.current);
    globalDebounce.current = window.setTimeout(() => {
      listFloatingSubsAction(tenantId, {
        q: globalSearch.trim(),
      }).then((r) => {
        if (r.status === 'success') setGlobalSubs(r.data);
        setGlobalLoading(false);
      });
    }, 150);
    return () => {
      if (globalDebounce.current) window.clearTimeout(globalDebounce.current);
    };
  }, [globalSearch, selectedTypeId, tenantId]);

  useEffect(() => {
    if (!selectedTypeId) {
      setSubs([]);
      setSubSearch('');
      return;
    }
    setLoadingSubs(true);
    if (subSearchDebounce.current) window.clearTimeout(subSearchDebounce.current);
    subSearchDebounce.current = window.setTimeout(() => {
      listFloatingSubsAction(tenantId, {
        dimension_type_id: selectedTypeId,
        q: subSearch || undefined,
      }).then((r) => {
        if (r.status === 'success') setSubs(r.data);
        setLoadingSubs(false);
      });
    }, 150);
    return () => {
      if (subSearchDebounce.current) window.clearTimeout(subSearchDebounce.current);
    };
  }, [selectedTypeId, tenantId, subSearch]);

  const handleAddGlobal = (sub: FloatingSub) => {
    // Lookup the dimension type from sub.dimension_type_id
    const dt = dimTypes.find((d) => d.id === sub.dimension_type_id);
    if (!dt) return;

    // Check allowed
    if (allowedDimensionCodes.length > 0 && !allowedDimensionCodes.includes(dt.code)) {
      return; // ignore
    }
    // Already used?
    if (value.some((v) => v.dimension_type_id === dt.id)) return;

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
    setGlobalSearch('');
    setGlobalSubs([]);
    setIsOpen(false);
    window.setTimeout(() => onSelectComplete?.(), 0);
  };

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
    setIsOpen(false);
    setSelectedTypeId('');
    window.setTimeout(() => onSelectComplete?.(), 0);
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
  const canOpen = value.length > 0 || availableTypes.length > 0;
  const selectedTypeName = dimTypes.find((d) => d.id === selectedTypeId)?.name;
  const triggerLabel = value.length > 0
    ? value.map((dim) => dim.floating_sub_name).join('، ')
    : '+ افزودن تفصیلی';
  const activeOptions = selectedTypeId ? subs : availableTypes;

  useEffect(() => {
    setHighlightedIndex(0);
  }, [selectedTypeId, subs.length, availableTypes.length]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (canOpen) setIsOpen(true);
    }
  };

  const handlePopoverKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
      setSelectedTypeId('');
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((index) => Math.min(index + 1, Math.max(activeOptions.length - 1, 0)));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (selectedTypeId) {
        const sub = subs[highlightedIndex];
        if (sub) handleAdd(sub);
        return;
      }

      const dimType = availableTypes[highlightedIndex];
      if (dimType) setSelectedTypeId(dimType.id);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => canOpen && setIsOpen((open) => !open)}
        onKeyDown={handleTriggerKeyDown}
        disabled={!canOpen}
        className={cn(
          'flex h-9 w-full items-center gap-2 rounded-md border bg-[var(--bg-primary)] px-2 text-xs outline-none transition-colors',
          'hover:border-[var(--border-secondary)] disabled:cursor-not-allowed disabled:opacity-50',
          missingRequired.length > 0 ? 'border-[var(--danger)]' : 'border-[var(--border-primary)]'
        )}
      >
        {value.length === 0 && <Plus size={12} className="shrink-0 text-[var(--text-tertiary)]" />}
        <span className="min-w-0 flex-1 truncate text-start text-[var(--text-primary)]">
          {triggerLabel}
        </span>
        {value.length > 1 && (
          <span className="shrink-0 rounded bg-[var(--bg-tertiary)] px-1.5 py-0.5 text-[10px] text-[var(--text-tertiary)]">
            {value.length}
          </span>
        )}
        <ChevronDown size={13} className="shrink-0 text-[var(--text-tertiary)]" />
      </button>

      {isOpen && dropdownPosition && (
        <div
          ref={popoverRef}
          tabIndex={-1}
          onKeyDown={handlePopoverKeyDown}
          className="fixed z-50 flex flex-col overflow-hidden rounded-md border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-lg"
          style={{
            top: dropdownPosition.top,
            bottom: dropdownPosition.bottom,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
        >
          <div className="border-b border-[var(--border-primary)] px-3 py-2">
            <div className="text-xs font-medium text-[var(--text-primary)]">تفصیلی‌های ردیف</div>
            {missingRequired.length > 0 && (
              <div className="mt-1 text-xs text-[var(--danger)]">
                الزامی: {missingRequired.map((c) => dimTypes.find((d) => d.code === c)?.name ?? c).join('، ')}
              </div>
            )}
          </div>

          <div className="min-h-0 overflow-y-auto p-2">
            {value.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {value.map((dim, idx) => (
                  <DimChip
                    key={`${dim.dimension_type_id}-${dim.floating_sub_id}`}
                    label={dim.floating_sub_name}
                    onRemove={() => handleRemove(idx)}
                  />
                ))}
              </div>
            )}

            {!selectedTypeId ? (
              <div className="space-y-2">
                {/* Global search across all dimension types */}
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="جستجوی سراسری تفصیلی‌ها (کد یا نام)..."
                  autoFocus
                  className="w-full h-8 px-2 text-xs rounded border border-[var(--border-secondary)] bg-[var(--bg-secondary)] focus:outline-none focus:border-[var(--brand-primary)]"
                />

                {inGlobalMode ? (
                  // Show global search results
                  globalLoading ? (
                    <div className="px-2 py-3 text-center text-xs text-[var(--text-tertiary)]">
                      در حال جستجو...
                    </div>
                  ) : globalSubs.length === 0 ? (
                    <div className="px-2 py-3 text-center text-xs text-[var(--text-tertiary)]">
                      موردی یافت نشد
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {globalSubs
                        .filter((sub) => {
                          // honor allowed list if provided
                          const dt = dimTypes.find((d) => d.id === sub.dimension_type_id);
                          if (!dt) return false;
                          if (allowedDimensionCodes.length > 0 && !allowedDimensionCodes.includes(dt.code)) return false;
                          // skip if already added
                          return !value.some((v) => v.dimension_type_id === dt.id);
                        })
                        .map((sub, index) => {
                          const dt = dimTypes.find((d) => d.id === sub.dimension_type_id);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleAddGlobal(sub)}
                              onMouseEnter={() => setHighlightedIndex(index)}
                              className={cn(
                                'flex h-9 w-full items-center gap-2 rounded px-2 text-start text-xs',
                                highlightedIndex === index ? 'bg-[var(--interactive-hover)]' : 'hover:bg-[var(--interactive-hover)]'
                              )}
                            >
                              <span className="shrink-0 font-mono text-[var(--text-tertiary)] tabular-nums">
                                {sub.code}
                              </span>
                              <span className="min-w-0 truncate text-[var(--text-primary)]">
                                {sub.name}
                              </span>
                              <span className="shrink-0 text-[10px] text-[var(--text-tertiary)] bg-[var(--bg-tertiary)] px-1.5 rounded">
                                {dt?.name ?? ''}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  )
                ) : (
                  // Default: type picker
                  availableTypes.length === 0 ? (
                    <div className="px-2 py-3 text-center text-xs text-[var(--text-tertiary)]">
                      همه تفصیلی‌های مجاز اضافه شده‌اند
                    </div>
                  ) : (
                    availableTypes.map((dt, index) => (
                      <button
                        key={dt.id}
                        type="button"
                        onClick={() => setSelectedTypeId(dt.id)}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        className={cn(
                          'flex h-9 w-full items-center rounded px-2 text-start text-xs text-[var(--text-primary)]',
                          highlightedIndex === index ? 'bg-[var(--interactive-hover)]' : 'hover:bg-[var(--interactive-hover)]'
                        )}
                      >
                        {dt.name}
                      </button>
                    ))
                  )
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="truncate text-xs text-[var(--text-tertiary)]">
                    انتخاب {selectedTypeName ?? 'تفصیلی'}
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSelectedTypeId(''); setSubSearch(''); }}
                    className="shrink-0 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    بازگشت
                  </button>
                </div>

                <input
                  type="text"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="جستجو بر اساس کد یا نام..."
                  autoFocus
                  className="w-full h-8 px-2 text-xs rounded border border-[var(--border-secondary)] bg-[var(--bg-secondary)] focus:outline-none focus:border-[var(--brand-primary)]"
                />

                {loadingSubs ? (
                  <div className="px-2 py-3 text-center text-xs text-[var(--text-tertiary)]">
                    در حال بارگذاری...
                  </div>
                ) : subs.length === 0 ? (
                  <div className="px-2 py-3 text-center text-xs text-[var(--text-tertiary)]">
                    {subSearch ? 'موردی یافت نشد' : 'تفصیلی موجود نیست'}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {subs.map((sub, index) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleAdd(sub)}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        className={cn(
                          'flex h-9 w-full items-center gap-2 rounded px-2 text-start text-xs',
                          highlightedIndex === index ? 'bg-[var(--interactive-hover)]' : 'hover:bg-[var(--interactive-hover)]'
                        )}
                      >
                        <span className="shrink-0 font-mono text-[var(--text-tertiary)] tabular-nums">
                          {sub.code}
                        </span>
                        <span className="min-w-0 truncate text-[var(--text-primary)]">
                          {sub.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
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
