'use client';

import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { toEnglishDigits } from '@/lib/utils/jalali';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { officialTaxUnitsAction, searchOfficialCatalogAction } from './actions';
import type { OfficialCatalogItem, OfficialTaxUnit } from './types';

export type TaxMappingDraft = {
  item: OfficialCatalogItem | null;
  code: string;
  unitCode: string;
};

const normalize = (s: string) => s.replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s_-]+/g, '').trim().toLowerCase();
function fullTaxCode(input: string) {
  const digits = toEnglishDigits(input).replace(/[\s\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '');
  return /^\d{13}$/.test(digits) ? digits : '';
}

const dateLabel = (n: number | null) => n ? `${String(n).slice(0, 4)}/${String(n).slice(4, 6)}/${String(n).slice(6, 8)}` : 'بدون انقضا';

export function TaxCatalogPicker({ tenantId, productName, unitName, value, onChange, onCopy, copying = false }: {
  tenantId: string; productName: string; unitName: string; value: TaxMappingDraft; onChange: (next: TaxMappingDraft) => void;
  onCopy?: (item: OfficialCatalogItem, unit: OfficialTaxUnit) => void; copying?: boolean;
}) {
  const [typedQuery, setTypedQuery] = useState<string | null>(null);
  const query = typedQuery ?? (value.code || productName);
  const [emptyQuery, setEmptyQuery] = useState<string | null>(null);
  const [results, setResults] = useState<OfficialCatalogItem[]>([]);
  const [units, setUnits] = useState<OfficialTaxUnit[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [error, setError] = useState('');
  const searchSequence = useRef(0);
  const submittedQuery = useRef('');

  const previousName = useRef(productName);
  useEffect(() => {
    if (previousName.current === productName) return;
    previousName.current = productName;
    setTypedQuery(productName);
    ++searchSequence.current;
    setResults([]); setHasMore(false); setLoading(false); setLoadingMore(false); setEmptyQuery(null); setError('');
  }, [productName]);

  useEffect(() => {
    let current = true;
    void officialTaxUnitsAction(tenantId).then((r) => {
      if (current && r.status === 'success') setUnits(r.data.filter((x) => x.active));
    });
    return () => { current = false; };
  }, [tenantId]);

  useEffect(() => {
    if (value.unitCode || !units.length) return;
    const exact = units.find((x) => normalize(x.name) === normalize(unitName));
    if (exact) onChange({ ...value, unitCode: exact.code });
  }, [unitName, units, value, onChange]);

  useEffect(() => {
    if (value.item || !value.code) return;
    let current = true;
    void searchOfficialCatalogAction(tenantId, value.code, 5).then((r) => {
      if (current && r.status === 'success') {
        const exact = r.data.items.find((x) => x.code === value.code);
        if (exact) onChange({ ...value, item: exact });
      }
    });
    return () => { current = false; };
  }, [tenantId, value, onChange]);

  const search = (input: string) => {
    const term = fullTaxCode(input) || input.trim();
    if (loading && submittedQuery.current === term) return;
    const sequence = ++searchSequence.current;
    setEmptyQuery(null);
    setResults([]); setHasMore(false); setNextOffset(0); setLoadingMore(false);
    if (term.length < 2) {
      setLoading(false);
      setError('برای جست‌وجو حداقل دو حرف یا رقم وارد کنید');
      return;
    }
    setLoading(true); setError('');
    submittedQuery.current = term;
    void searchOfficialCatalogAction(tenantId, submittedQuery.current, 50, 0).then((r) => {
      if (sequence !== searchSequence.current) return;
      setLoading(false);
      if (r.status === 'error') { setError(r.message); setResults([]); }
      else {
        setResults(r.data.items);
        setEmptyQuery(r.data.items.length === 0 ? submittedQuery.current : null);
        setHasMore(r.data.has_more);
        setNextOffset(r.data.next_offset);
      }
    });
  };

  const editQuery = (input: string) => {
    setTypedQuery(input);
    onChange({ ...value, code: fullTaxCode(input), item: null });
    setEmptyQuery(null);
    if (fullTaxCode(input)) {
      search(input);
    } else if (fullTaxCode(submittedQuery.current)) {
      ++searchSequence.current;
      submittedQuery.current = '';
      setResults([]); setHasMore(false); setLoading(false); setLoadingMore(false); setError('');
    }
  };

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    const sequence = searchSequence.current;
    setLoadingMore(true); setError('');
    void searchOfficialCatalogAction(tenantId, submittedQuery.current, 50, nextOffset).then((r) => {
      if (sequence !== searchSequence.current) return;
      setLoadingMore(false);
      if (r.status === 'error') { setError(r.message); return; }
      setResults((current) => {
        const seen = new Set(current.map((item) => item.code));
        return [...current, ...r.data.items.filter((item) => !seen.has(item.code))];
      });
      setHasMore(r.data.has_more);
      setNextOffset(r.data.next_offset);
    });
  };


  return (
    <div className="space-y-3">
      <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
        <FormField label="شناسه مالیاتی کالا" htmlFor="tax_catalog_search">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1"><Search size={15} className="absolute end-3 top-3 text-[var(--text-tertiary)]" />
              <Input id="tax_catalog_search" value={query} placeholder="نام کالا یا شناسه ۱۳ رقمی" onChange={(e) => editQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(query); } }} className="pe-9" />
            </div>
            <Button type="button" loading={loading} onClick={() => search(query)}>جست‌وجو</Button>
          </div>
        </FormField>
        <FormField label="واحد رسمی سامانه مودیان" htmlFor="tax_official_unit" hint={`واحد داخلی فعلی: ${unitName || 'تعیین نشده'}`}>
          <select id="tax_official_unit" value={value.unitCode} onChange={(e) => onChange({ ...value, unitCode: e.target.value })}
            className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
            <option value="">— انتخاب واحد رسمی —</option>
            {units.map((u) => <option key={u.code} value={u.code}>{u.name} — {u.code}</option>)}
          </select>
        </FormField>
        {onCopy && <Button type="button" className="sm:mt-6" loading={copying}
          disabled={!value.item || !units.some((unit) => unit.code === value.unitCode) || copying}
          onClick={() => {
            const unit = units.find((unit) => unit.code === value.unitCode);
            if (value.item && unit) onCopy(value.item, unit);
          }}>کپی مشخصات</Button>}
      </div>
      {emptyQuery && emptyQuery === (fullTaxCode(query) || query.trim()) && <p role="status" className="text-xs text-[var(--text-secondary)]">
        {/^[0-9۰-۹٠-٩]{13}$/.test(emptyQuery)
          ? <>برای شناسهٔ <bdi>{emptyQuery}</bdi> در کاتالوگ فعلی رکار نتیجه‌ای پیدا نشد. شناسه واردشده با انتخاب واحد رسمی قابل ذخیره است.</>
          : 'شناسه‌ای پیدا نشد. نام کوتاه‌تر یا شناسه ۱۳ رقمی را جست‌وجو کنید.'}
      </p>}
      {loading && <p className="text-xs text-[var(--text-secondary)]">در حال جست‌وجو…</p>}
      {error && <Alert variant="danger">{error}</Alert>}
      {!!results.length && <div className="max-h-[min(16rem,40dvh)] space-y-1 overflow-auto rounded-lg border border-[var(--border-primary)] p-2">
        {results.map((item) => <button key={`${item.code}:${item.run_date}`} type="button"
          onClick={() => {
            ++searchSequence.current;
            setResults([]); setHasMore(false); setLoadingMore(false);
            setTypedQuery(item.code);
            onChange({ ...value, code: item.code, item });
          }}
          className={`block w-full rounded-md border px-3 py-2 text-start text-xs ${value.code === item.code ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)]' : 'border-transparent hover:bg-[var(--bg-secondary)]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2"><b dir="ltr">{item.code}</b><span>{item.taxable_label} — نرخ {Number(item.vat_rate).toLocaleString('fa-IR')}٪</span></div>
          <div className="mt-1 leading-5 text-[var(--text-secondary)]">{item.description}</div>
          <div className="mt-1 text-[var(--text-tertiary)]">اعتبار از {dateLabel(item.run_date)} تا {dateLabel(item.expiration_date)} · {item.identifier_type}</div>
        </button>)}
      </div>}
      {hasMore && <Button type="button" size="sm" variant="secondary" loading={loadingMore} onClick={loadMore}>
        نمایش نتایج بیشتر
      </Button>}
      {value.code && <div className="rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs">
        {value.item && <div className="mb-1 leading-5">{value.item.description}</div>}
        شناسه قابل ذخیره: <b dir="ltr">{value.code}</b>{value.item && <> — نرخ رسمی {Number(value.item.vat_rate).toLocaleString('fa-IR')}٪</>}
      </div>}

    </div>
  );
}
