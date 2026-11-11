'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Alert, FormField, Input } from '@/components/ui';
import { officialTaxUnitsAction, searchOfficialCatalogAction } from './actions';
import type { OfficialCatalogItem, OfficialTaxUnit } from './types';

export type TaxMappingDraft = {
  item: OfficialCatalogItem | null;
  code: string;
  unitCode: string;
};

const normalize = (s: string) => s.replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s_-]+/g, '').trim().toLowerCase();
const dateLabel = (n: number | null) => n ? `${String(n).slice(0, 4)}/${String(n).slice(4, 6)}/${String(n).slice(6, 8)}` : 'بدون انقضا';

export function TaxCatalogPicker({ tenantId, productName, unitName, value, onChange }: {
  tenantId: string; productName: string; unitName: string; value: TaxMappingDraft; onChange: (next: TaxMappingDraft) => void;
}) {
  const [query, setQuery] = useState(value.code || productName);
  const [results, setResults] = useState<OfficialCatalogItem[]>([]);
  const [units, setUnits] = useState<OfficialTaxUnit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void officialTaxUnitsAction(tenantId).then((r) => {
      if (r.status === 'error') return;
      setUnits(r.data.filter((x) => x.active));
      if (!value.unitCode) {
        const exact = r.data.find((x) => normalize(x.name) === normalize(unitName));
        if (exact) onChange({ ...value, unitCode: exact.code });
      }
    });
  // Loading the authoritative unit list once is intentional; value changes
  // are handled by the separate unit-name effect below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  useEffect(() => {
    if (value.unitCode || !units.length) return;
    const exact = units.find((x) => normalize(x.name) === normalize(unitName));
    if (exact) onChange({ ...value, unitCode: exact.code });
  }, [unitName, units, value, onChange]);

  useEffect(() => {
    if (value.item || !value.code) return;
    void searchOfficialCatalogAction(tenantId, value.code, 5).then((r) => {
      if (r.status === 'success') {
        const exact = r.data.find((x) => x.code === value.code);
        if (exact) onChange({ ...value, item: exact });
      }
    });
  }, [tenantId, value, onChange]);

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    const timer = window.setTimeout(() => {
      setLoading(true); setError('');
      void searchOfficialCatalogAction(tenantId, query.trim(), 20).then((r) => {
        setLoading(false);
        if (r.status === 'error') { setError(r.message); setResults([]); }
        else setResults(r.data);
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [tenantId, query]);

  const selectedUnit = useMemo(() => units.find((x) => x.code === value.unitCode), [units, value.unitCode]);
  return (
    <div className="space-y-3">
      <FormField label="جست‌وجوی کاتالوگ رسمی" htmlFor="tax_catalog_search" hint="نام، برند، وزن یا شناسه ۱۳ رقمی را وارد کنید؛ انتخاب نهایی همیشه با تأیید شماست.">
        <div className="relative"><Search size={15} className="absolute end-3 top-3 text-[var(--text-tertiary)]" />
          <Input id="tax_catalog_search" value={query} onChange={(e) => setQuery(e.target.value)} className="pe-9" />
        </div>
      </FormField>
      {loading && <p className="text-xs text-[var(--text-secondary)]">در حال جست‌وجو…</p>}
      {error && <Alert variant="danger">{error}</Alert>}
      {!!results.length && <div className="max-h-72 space-y-1 overflow-auto rounded-lg border border-[var(--border-primary)] p-2">
        {results.map((item) => <button key={`${item.code}:${item.run_date}`} type="button"
          onClick={() => onChange({ ...value, code: item.code, item })}
          className={`block w-full rounded-md border px-3 py-2 text-start text-xs ${value.code === item.code ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-50)]' : 'border-transparent hover:bg-[var(--bg-secondary)]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2"><b dir="ltr">{item.code}</b><span>{item.taxable_label} — نرخ {Number(item.vat_rate).toLocaleString('fa-IR')}٪</span></div>
          <div className="mt-1 leading-5 text-[var(--text-secondary)]">{item.description}</div>
          <div className="mt-1 text-[var(--text-tertiary)]">اعتبار از {dateLabel(item.run_date)} تا {dateLabel(item.expiration_date)} · {item.identifier_type}</div>
        </button>)}
      </div>}
      {value.code && <div className="rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs">
        شناسه انتخاب‌شده: <b dir="ltr">{value.code}</b>{value.item && <> — نرخ رسمی {Number(value.item.vat_rate).toLocaleString('fa-IR')}٪</>}
      </div>}
      <FormField label="واحد رسمی سامانه مودیان" htmlFor="tax_official_unit" hint={`واحد داخلی فعلی: ${unitName || 'تعیین نشده'}`}>
        <select id="tax_official_unit" value={value.unitCode} onChange={(e) => onChange({ ...value, unitCode: e.target.value })}
          className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
          <option value="">— انتخاب واحد رسمی —</option>
          {units.map((u) => <option key={u.code} value={u.code}>{u.name} — {u.code}</option>)}
        </select>
      </FormField>
      {selectedUnit && <p className="text-xs text-[var(--text-tertiary)]">مرجع: {selectedUnit.document_version}، تاریخ سند {dateLabel(selectedUnit.document_date)}</p>}
    </div>
  );
}
