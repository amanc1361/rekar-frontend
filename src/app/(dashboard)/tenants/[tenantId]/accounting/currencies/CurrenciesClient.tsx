'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Save, X, Trash2, ArrowRightLeft, TrendingUp, Globe } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  upsertExchangeRateAction, deleteExchangeRateAction,
} from '@/features/accounting/actions';
import type { Currency, ExchangeRate } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  currencies: Currency[];
  initialRates: ExchangeRate[];
};

export function CurrenciesClient({ tenantId, currencies, initialRates }: Props) {
  const router = useRouter();
  const [rates, setRates] = useState(initialRates);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleAdded = (newRate: ExchangeRate) => {
    setRates((cur) => [newRate, ...cur.filter((r) =>
      !(r.from_currency === newRate.from_currency &&
        r.to_currency === newRate.to_currency &&
        r.rate_date === newRate.rate_date)
    )]);
    setAdding(false);
    router.refresh();
  };

  const handleDelete = async (id: string, label: string) => {
    if (!await confirmAction(`نرخ ${label} حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteExchangeRateAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setRates((cur) => cur.filter((x) => x.id !== id));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            ارزها و نرخ تبدیل
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت ارزها و ثبت نرخ تبدیل روزانه — مبنای محاسبات ارزی
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/accounting/fx`}>
            <Button variant="ghost" iconStart={<TrendingUp size={14} />}>
              تجدید ارزیابی ارز
            </Button>
          </Link>
          <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setAdding(true)}>
            ثبت نرخ
          </Button>
        </div>
      </div>

      {/* ارزهای فعال */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Globe size={16} />
            ارزهای فعال
          </h3>
          <div className="flex flex-wrap gap-2">
            {currencies.map((c) => (
              <div
                key={c.code}
                className="px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm flex items-center gap-2"
              >
                <span className="font-mono font-semibold">{c.code}</span>
                <span className="text-[var(--text-secondary)]">{c.name}</span>
                {c.symbol && (
                  <span className="text-xs text-[var(--text-tertiary)]">({c.symbol})</span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {adding && (
        <Card>
          <CardContent className="p-4">
            <UpsertRateForm
              tenantId={tenantId}
              currencies={currencies}
              onCancel={() => setAdding(false)}
              onSaved={handleAdded}
            />
          </CardContent>
        </Card>
      )}

      {/* لیست نرخ‌ها */}
      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <ArrowRightLeft size={16} />
              نرخ‌های ثبت‌شده
              <Badge variant="default">{toFa(rates.length)}</Badge>
            </h3>
          </div>
          {rates.length === 0 ? (
            <div className="p-12 text-center">
              <ArrowRightLeft size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
              <h3 className="font-semibold text-[var(--text-primary)] mb-1">نرخی ثبت نشده</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                برای استفاده از ارز، ابتدا نرخ تبدیل را ثبت کنید
              </p>
              <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setAdding(true)}>
                ثبت نرخ
              </Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">از ارز</th>
                  <th className="px-4 py-2 text-start"></th>
                  <th className="px-4 py-2 text-start">به ارز</th>
                  <th className="px-4 py-2 text-end">نرخ</th>
                  <th className="px-4 py-2 text-start">تاریخ</th>
                  <th className="px-4 py-2 text-end w-20"></th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                    <td className="px-4 py-2.5">
                      <span className="font-mono font-semibold">{r.from_currency}</span>
                    </td>
                    <td className="px-4 py-2.5 text-center text-[var(--text-tertiary)]">
                      <ArrowRightLeft size={14} className="inline" />
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-mono font-semibold">{r.to_currency}</span>
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                      {formatNumber(r.rate)}
                    </td>
                    <td className="px-4 py-2.5 text-xs tabular-nums" dir="ltr">
                      {formatIsoJalali(r.rate_date)}
                    </td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button" title="حذف"
                        onClick={() => handleDelete(r.id, `${r.from_currency}→${r.to_currency} (${r.rate_date})`)}
                        disabled={pending}
                        className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)] mx-auto"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Form ─────────────────────────────────────────────────────

function UpsertRateForm({
  tenantId, currencies, onCancel, onSaved,
}: {
  tenantId: string;
  currencies: Currency[];
  onCancel: () => void;
  onSaved: (r: ExchangeRate) => void;
}) {
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('IRR');
  const [rate, setRate] = useState('');
  const [rateDate, setRateDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!rate || parseFloat(rate) <= 0) {
      setError('نرخ باید بزرگ‌تر از صفر باشد');
      return;
    }
    if (fromCurrency === toCurrency) {
      setError('ارز مبدا و مقصد یکسان است');
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await upsertExchangeRateAction(tenantId, {
        from_currency: fromCurrency, to_currency: toCurrency,
        rate, rate_date: rateDate,
      });
      if (r.status === 'error') {
        setError(r.message); return;
      }
      // ساخت یک ExchangeRate موقت برای نمایش (id خالی)
      onSaved({
        id: crypto.randomUUID(),
        from_currency: fromCurrency, to_currency: toCurrency,
        rate, rate_date: rateDate,
        created_at: new Date().toISOString(),
      });
    });
  };

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <Plus size={16} />
        ثبت نرخ جدید
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">از ارز</label>
          <select
            value={fromCurrency} onChange={(e) => setFromCurrency(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">به ارز</label>
          <select
            value={toCurrency} onChange={(e) => setToCurrency(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            نرخ <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={rate} onChange={(e) => setRate(e.target.value)}
            disabled={pending}
            placeholder="مثلاً ۸۵۰۰۰"
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ</label>
          <JalaliDateInput value={rateDate} onChange={(value) => setRateDate(value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
      </div>
      {fromCurrency && toCurrency && rate && (
        <div className="text-xs text-[var(--text-tertiary)]">
          {toFa(1)} {fromCurrency} = {formatNumber(rate)} {toCurrency}
        </div>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending} iconStart={<X size={14} />}>
          انصراف
        </Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending} iconStart={<Save size={14} />}>
          ذخیره
        </Button>
      </div>
    </div>
  );
}
