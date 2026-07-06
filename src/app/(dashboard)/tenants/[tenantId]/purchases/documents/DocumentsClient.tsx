'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Receipt, Filter } from 'lucide-react';
import { Card, CardContent, Input, Badge } from '@/components/ui';
import { cn, formatNumber, formatDate } from '@/lib/utils';
import { PurchaseStatusBadge } from '@/features/purchases/components/PurchaseStatusBadge';
import { getPurchaseDocTypeLabel } from '@/features/purchases/helpers';
import type { PurchaseDocument, Supplier, FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  initialDocuments: PurchaseDocument[];
  suppliers: Supplier[];
  fiscalYears: FiscalYearAccounting[];
  initialFyId: string;
  initialType: string;
  initialStatus: string;
};

export function DocumentsClient({
  tenantId, initialDocuments, suppliers,
  initialType, initialStatus,
}: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(initialType);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [supplierFilter, setSupplierFilter] = useState('');

  const supplierMap = useMemo(() => {
    const m = new Map<string, Supplier>();
    for (const s of suppliers) m.set(s.id, s);
    return m;
  }, [suppliers]);

  const filtered = useMemo(() => {
    const lower = search.toLowerCase();
    return initialDocuments.filter((d) => {
      if (typeFilter && d.document_type !== typeFilter) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (supplierFilter && d.supplier_id !== supplierFilter) return false;
      if (!search) return true;
      const supplier = supplierMap.get(d.supplier_id);
      return (
        d.reference?.toLowerCase().includes(lower) ||
        d.description?.toLowerCase().includes(lower) ||
        String(d.document_number).includes(search) ||
        supplier?.name.toLowerCase().includes(lower)
      );
    });
  }, [initialDocuments, search, typeFilter, statusFilter, supplierFilter, supplierMap]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو شماره، تامین‌کننده، توضیحات..." className="ps-10" />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="md:col-span-2 h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="">همه انواع</option>
              <option value="order">سفارش</option>
              <option value="invoice">فاکتور</option>
              <option value="return">برگشت</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="md:col-span-2 h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="draft">پیش‌نویس</option>
              <option value="confirmed">تأیید شده</option>
              <option value="voided">لغوشده</option>
            </select>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="md:col-span-3 h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="">همه تامین‌کنندگان</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Receipt size={28} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <p className="text-sm text-[var(--text-secondary)]">
              {initialDocuments.length === 0 ? 'هنوز سند خرید ثبت نشده' : 'سندی پیدا نشد'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-3 py-2.5 text-start w-20">شماره</th>
                <th className="px-3 py-2.5 text-start w-24">نوع</th>
                <th className="px-3 py-2.5 text-start w-24">تاریخ</th>
                <th className="px-3 py-2.5 text-start">تامین‌کننده</th>
                <th className="px-3 py-2.5 text-end w-32">مبلغ کل</th>
                <th className="px-3 py-2.5 text-end w-32">پرداخت‌شده</th>
                <th className="px-3 py-2.5 text-center w-28">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const supplier = supplierMap.get(d.supplier_id);
                const remaining = Number(d.total_amount) - Number(d.paid_amount);
                return (
                  <tr key={d.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                    <td className="px-3 py-2.5 font-mono text-xs tabular-nums">
                      <Link href={`/tenants/${tenantId}/purchases/documents/${d.id}`} className="text-[var(--text-primary)] hover:underline">
                        #{d.document_number}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{getPurchaseDocTypeLabel(d.document_type)}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)] tabular-nums">{formatDate(d.document_date)}</td>
                    <td className="px-3 py-2.5">{supplier?.name ?? '—'}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(d.total_amount)}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums">
                      {Number(d.paid_amount) > 0 ? (
                        <span className={cn(remaining > 0 ? 'text-[var(--warning)]' : 'text-[var(--success)]')}>
                          {formatNumber(d.paid_amount)}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <PurchaseStatusBadge status={d.status} size="sm" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <p className="text-xs text-[var(--text-tertiary)] text-center">
        {filtered.length} از {initialDocuments.length} سند
      </p>
    </div>
  );
}
