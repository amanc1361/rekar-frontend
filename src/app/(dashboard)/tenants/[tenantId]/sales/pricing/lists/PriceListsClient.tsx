'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Tags, Plus, ArrowRight, Edit2, Trash2, Package, Calendar, Star } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { deletePriceListAction } from '@/features/pricing/actions';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { PriceList } from '@/features/pricing/api';

type Props = {
  tenantId: string;
  initialLists: PriceList[];
};

export function PriceListsClient({ tenantId, initialLists }: Props) {
  const [lists, setLists] = useState(initialLists);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`لیست «${name}» حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deletePriceListAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setLists((cur) => cur.filter((p) => p.id !== id));
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            لیست‌های قیمت
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            هر مشتری می‌تواند به یک لیست قیمت متصل شود
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="price-lists" />
          <Link href={`/tenants/${tenantId}/sales/pricing`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/sales/pricing/lists/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>لیست جدید</Button>
          </Link>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {lists.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Tags size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <h3 className="font-semibold mb-1">لیست قیمتی تعریف نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              لیست قیمت می‌گذارد قیمت متفاوت per مشتری داشته باشید
            </p>
            <Link href={`/tenants/${tenantId}/sales/pricing/lists/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>اولین لیست</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lists.map((p) => (
            <Card key={p.id} className={!p.is_active ? 'opacity-60' : ''}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className={`p-2 rounded-md shrink-0 ${
                      p.is_active
                        ? 'bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)]'
                    }`}>
                      <Tags size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-semibold text-sm">{p.name}</h3>
                        {p.is_default && (
                          <Badge variant="info" size="sm">
                            <span className="inline-flex items-center gap-0.5">
                              <Star size={9} />
                              پیش‌فرض
                            </span>
                          </Badge>
                        )}
                      </div>
                      {p.code && (
                        <p className="text-xs text-[var(--text-tertiary)] mt-0.5 tabular-nums" dir="ltr">
                          {p.code}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={p.is_active ? 'success' : 'default'}>
                    {p.is_active ? 'فعال' : 'غیرفعال'}
                  </Badge>
                </div>

                {p.description && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{p.description}</p>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Package size={11} className="text-[var(--text-tertiary)]" />
                    <span>{toFa(p.item_count)} محصول</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span className="text-[var(--text-tertiary)]">روش:</span>
                    <span>
                      {p.default_pricing_method === 'absolute' ? 'مطلق' : 'فرمول'}
                    </span>
                  </div>
                  {(p.valid_from || p.valid_to) && (
                    <div className="col-span-2 flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <Calendar size={11} className="text-[var(--text-tertiary)]" />
                      <span className="tabular-nums" dir="ltr">
                        {p.valid_from ? formatIsoJalali(p.valid_from) : '—'}
                        {' '}تا{' '}
                        {p.valid_to ? formatIsoJalali(p.valid_to) : '—'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 pt-2 border-t border-[var(--border-primary)]">
                  <div className="flex-1" />
                  <Link href={`/tenants/${tenantId}/sales/pricing/lists/${p.id}/edit`}>
                    <Button variant="ghost" size="sm" iconStart={<Edit2 size={11} />}>
                      ویرایش
                    </Button>
                  </Link>
                  <button
                    type="button" title="حذف"
                    onClick={() => handleDelete(p.id, p.name)} disabled={pending}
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
