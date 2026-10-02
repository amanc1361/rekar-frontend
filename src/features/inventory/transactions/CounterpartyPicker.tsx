'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchableSelect, type SearchableOption } from '@/components/ui';
import { listTafsilisAction } from '@/features/accounting/actions/tafsili';

/** نوع تفصیلی «خریدار/فروشنده» در Accounting (طرف حساب‌های Store از همین نوع تفصیلی دارند) */
const BUYER_SELLER_DETAIL_TYPE = 11;

/**
 * طرف مقابل سند انبار = تفصیلی حسابداری (Inventory → Accounting). انبار موجودیت
 * Store را نمی‌شناسد؛ هر طرف حساب خریدار/فروشنده یک تفصیلی از همین نوع دارد.
 */
export function CounterpartyPicker({ tenantId, value, label, onChange }: {
  tenantId: string; value: string | null; label?: string; onChange: (id: string | null) => void;
}) {
  const [options, setOptions] = useState<SearchableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  const search = (q: string) => {
    const n = ++seq.current;
    setLoading(true);
    listTafsilisAction(tenantId, { tafsiliType: BUYER_SELLER_DETAIL_TYPE, q, activeOnly: true, limit: 30 }).then((r) => {
      if (n !== seq.current) return; // پاسخ کهنه‌ی جست‌وجوی قبلی
      setLoading(false);
      if (r.status === 'success') setOptions(r.data.map((t) => ({ id: t.id, name: t.name, hint: t.code })));
    });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { search(''); }, [tenantId]);
  return (
    <SearchableSelect aria-label="طرف مقابل" options={options} value={value} selectedLabel={label} loading={loading}
      placeholder="جست‌وجوی طرف حساب (نام یا کد)" onSearch={search} onChange={(id) => onChange(id)} />
  );
}
