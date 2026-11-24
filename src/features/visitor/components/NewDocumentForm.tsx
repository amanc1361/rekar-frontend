'use client';

import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Plus, Trash2, Save, AlertCircle, Search, X, Package, ScanLine,
} from 'lucide-react';
import {
  visitorGetCustomer, visitorCreateDocument, visitorListFiscalYears,
  visitorSetDocumentSignature,
  type VisitorProduct,
} from '@/features/visitor/api';
import { getProductsOffline } from '@/features/visitor/lib/offlineRepo';
import { getVisitorErrorMessage } from '@/features/visitor/lib/client';
import { BarcodeScanner } from '@/features/visitor/components/BarcodeScanner';
import { SignaturePad } from '@/features/visitor/components/SignaturePad';
import { toFa, formatNumber, cn } from '@/lib/utils';
import type { Customer, FiscalYearAccounting } from '@/types/api';

type Props = {
  customerId: string;
  docType: 'quote' | 'invoice';
};

type DraftLine = {
  product: VisitorProduct | null;
  quantity: string;
  unit_price: string;
  discount_pct: string;
  tax_rate: string;
};

const emptyLine = (): DraftLine => ({
  product: null,
  quantity: '1',
  unit_price: '0',
  discount_pct: '0',
  tax_rate: '0',
});

export function NewDocumentForm({ customerId, docType }: Props) {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [fyId, setFyId] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([emptyLine()]);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [productPicker, setProductPicker] = useState<number | null>(null); // index of line being picked
  const [pendingSignDoc, setPendingSignDoc] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [c, fys] = await Promise.all([
          visitorGetCustomer(customerId),
          visitorListFiscalYears(),
        ]);
        if (cancelled) return;
        setCustomer(c);
        // pick first open fy
        const open = fys.find((f) => f.status === 'open');
        if (open) setFyId(open.id);
        else if (fys[0]) setFyId(fys[0].id);
      } catch (e) {
        if (!cancelled) setError(getVisitorErrorMessage(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customerId]);

  // calculate totals
  const totals = lines.reduce(
    (acc, l) => {
      const qty = Number(l.quantity) || 0;
      const price = Number(l.unit_price) || 0;
      const discPct = Number(l.discount_pct) || 0;
      const taxRate = Number(l.tax_rate) || 0;
      const lineGross = qty * price;
      const lineDisc = lineGross * (discPct / 100);
      const lineNet = lineGross - lineDisc;
      const lineTax = lineNet * (taxRate / 100);
      return {
        subtotal: acc.subtotal + lineNet,
        tax: acc.tax + lineTax,
        total: acc.total + lineNet + lineTax,
      };
    },
    { subtotal: 0, tax: 0, total: 0 },
  );

  const handleSubmit = async () => {
    setError(null);
    const validLines = lines.filter((l) => l.product && Number(l.quantity) > 0);
    if (validLines.length === 0) {
      setError('حداقل یک قلم با محصول و تعداد لازم است');
      return;
    }
    if (!fyId) {
      setError('دوره مالی فعال یافت نشد');
      return;
    }

    setSubmitting(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const doc = await visitorCreateDocument({
        fiscal_year_id: fyId,
        document_type: docType,
        document_date: today,
        customer_id: customerId,
        description: description.trim() || undefined,
        lines: validLines.map((l) => ({
          product_id: l.product!.id,
          quantity: l.quantity,
          unit_price: l.unit_price,
          discount_pct: l.discount_pct || '0',
          tax_rate: l.tax_rate || '0',
        })),
      });
      // اگر invoice است، signature pad نشان بده (proof-of-delivery)
      if (docType === 'invoice' && customer) {
        setPendingSignDoc({ id: doc.id, name: customer.name });
        setSubmitting(false);
      } else {
        router.replace(`/v/documents/${doc.id}`);
      }
    } catch (e) {
      setError(getVisitorErrorMessage(e));
      setSubmitting(false);
    }
  };

  const handleSignatureSubmit = async (dataUrl: string) => {
    if (!pendingSignDoc) return;
    try {
      await visitorSetDocumentSignature(pendingSignDoc.id, dataUrl);
    } catch (e) {
      // ignore — signature optional است، اگر شکست خورد، سند ذخیره شده
      console.warn('signature failed:', getVisitorErrorMessage(e));
    }
    router.replace(`/v/documents/${pendingSignDoc.id}`);
  };

  const handleSkipSignature = () => {
    if (pendingSignDoc) {
      router.replace(`/v/documents/${pendingSignDoc.id}`);
    }
  };

  if (!customer) {
    return <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">در حال بارگذاری...</div>;
  }

  return (
    <div className="min-h-dvh pb-40">
      <header className="sticky top-0 z-30 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-5 py-3 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-1 -ms-1">
          <ArrowRight size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-[var(--text-tertiary)]">
            {docType === 'invoice' ? 'فاکتور جدید' : 'پیش‌فاکتور جدید'} برای
          </div>
          <h1 className="text-base font-bold truncate">{customer.name}</h1>
        </div>
      </header>

      <div className="px-3 py-3 space-y-3">
        {/* Lines */}
        {lines.map((l, idx) => (
          <LineRow
            key={idx}
            index={idx}
            line={l}
            onChange={(updated) => {
              setLines((cur) => cur.map((x, i) => (i === idx ? updated : x)));
            }}
            onRemove={() => setLines((cur) => cur.filter((_, i) => i !== idx))}
            onPickProduct={() => setProductPicker(idx)}
            canRemove={lines.length > 1}
          />
        ))}

        <button
          type="button"
          onClick={() => setLines((cur) => [...cur, emptyLine()])}
          className="w-full h-12 rounded-lg border border-dashed border-[var(--border-primary)] text-sm text-[var(--text-secondary)] flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Plus size={16} />
          افزودن قلم
        </button>

        {/* Description */}
        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] p-3">
          <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-2">
            توضیحات (اختیاری)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full p-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
            placeholder="یادداشت برای این سفارش..."
          />
        </div>

        {/* Totals card */}
        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] p-4 space-y-2">
          <TotalRow label="جمع کل خالص" value={totals.subtotal} />
          <TotalRow label="مالیات" value={totals.tax} subtle />
          <div className="border-t border-[var(--border-primary)] pt-2">
            <TotalRow label="مبلغ نهایی" value={totals.total} bold />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)] text-sm">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Sticky submit */}
      <div className="fixed bottom-0 inset-x-0 bg-[var(--bg-primary)] border-t border-[var(--border-primary)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full h-12 rounded-lg bg-[var(--primary)] text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
        >
          <Save size={16} />
          {submitting ? 'در حال ثبت...' : `ثبت ${docType === 'invoice' ? 'فاکتور' : 'پیش‌فاکتور'}`}
        </button>
      </div>

      {/* Product picker overlay */}
      {productPicker !== null && (
        <ProductPicker
          onPick={(p) => {
            setLines((cur) =>
              cur.map((x, i) =>
                i === productPicker ? { ...x, product: p } : x,
              ),
            );
            setProductPicker(null);
          }}
          onClose={() => setProductPicker(null)}
        />
      )}

      {/* Signature pad overlay (Phase 4.5: proof-of-delivery) */}
      {pendingSignDoc && (
        <SignaturePad
          title="امضای تأیید سفارش"
          customerName={pendingSignDoc.name}
          submitLabel="تأیید و ذخیره"
          onSubmit={handleSignatureSubmit}
          onCancel={handleSkipSignature}
        />
      )}
    </div>
  );
}

function LineRow({
  index, line, onChange, onRemove, onPickProduct, canRemove,
}: {
  index: number;
  line: DraftLine;
  onChange: (l: DraftLine) => void;
  onRemove: () => void;
  onPickProduct: () => void;
  canRemove: boolean;
}) {
  return (
    <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-xs text-[var(--text-tertiary)]">قلم {toFa(index + 1)}</div>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="p-1 text-[var(--text-tertiary)]"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onPickProduct}
        className={cn(
          'w-full h-12 rounded-lg border text-sm text-start px-3',
          line.product
            ? 'border-[var(--border-primary)] bg-[var(--bg-secondary)]/40'
            : 'border-dashed border-[var(--primary)] text-[var(--primary)]',
        )}
      >
        {line.product ? line.product.name : '+ انتخاب محصول'}
      </button>

      {line.product && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <NumField
              label="تعداد"
              value={line.quantity}
              onChange={(v) => onChange({ ...line, quantity: v })}
            />
            <label className="block text-xs text-[var(--text-tertiary)]">قیمت واحد
              <MoneyInput
                value={line.unit_price}
                onChange={(v) => onChange({ ...line, unit_price: v })}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <NumField
              label="تخفیف ٪"
              value={line.discount_pct}
              onChange={(v) => onChange({ ...line, discount_pct: v })}
            />
            <NumField
              label="مالیات ٪"
              value={line.tax_rate}
              onChange={(v) => onChange({ ...line, tax_rate: v })}
            />
          </div>
        </>
      )}
    </div>
  );
}

function NumField({
  label, value, onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs text-[var(--text-tertiary)] mb-1">{label}</label>
      <input
        type="number"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-11 px-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-end tabular-nums text-sm"
        dir="ltr"
      />
    </div>
  );
}

function TotalRow({
  label, value, bold, subtle,
}: {
  label: string;
  value: number;
  bold?: boolean;
  subtle?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn('text-sm', subtle && 'text-[var(--text-tertiary)]')}>
        {label}
      </span>
      <span className={cn('tabular-nums', bold ? 'text-lg font-bold' : 'text-sm')}>
        {formatNumber(value)}
      </span>
    </div>
  );
}

function ProductPicker({
  onPick, onClose,
}: {
  onPick: (p: VisitorProduct) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [list, setList] = useState<VisitorProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [showScanner, setShowScanner] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const handler = setTimeout(async () => {
      try {
        // از offline repo استفاده می‌کنیم تا در صورت آفلاین هم کار کند
        const cached = await getProductsOffline({
          query,
          onUpdate: (fresh) => {
            if (!cancelled) setList(fresh);
          },
        });
        if (!cancelled) setList(cached);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(handler);
    };
  }, [query]);

  const handleBarcode = async (code: string) => {
    setShowScanner(false);
    setScanError(null);
    // اول در cache local جست‌وجو کن (سریع‌ترین، حتی آفلاین)
    const matched = list.find(
      (p) => p.code === code || p.code.toLowerCase() === code.toLowerCase(),
    );
    if (matched) {
      onPick(matched);
      return;
    }
    // در غیر این صورت همان code را در search box بگذار تا server هم چک کند
    setQuery(code);
    // یک toast کوچک
    setScanError(`بارکد ${code} اسکن شد — در جستجو...`);
    setTimeout(() => setScanError(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-primary)] flex flex-col" dir="rtl">
      <header className="border-b border-[var(--border-primary)] px-5 py-3 flex items-center gap-3">
        <button onClick={onClose} className="p-1 -ms-1">
          <X size={20} />
        </button>
        <h2 className="text-base font-bold flex-1">انتخاب محصول</h2>
        <button
          type="button"
          onClick={() => setShowScanner(true)}
          className="p-2 -me-2 text-[var(--primary)]"
          title="اسکن بارکد"
        >
          <ScanLine size={20} />
        </button>
      </header>

      <div className="px-3 py-3 border-b border-[var(--border-primary)]">
        <div className="relative">
          <Search
            size={16}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
          />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو نام، کد یا بارکد..."
            className="w-full h-11 ps-10 pe-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
          />
        </div>
        {scanError && (
          <div className="mt-2 text-xs text-[var(--info,#1e40af)]">{scanError}</div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="text-center text-sm text-[var(--text-tertiary)] py-8">
            در حال بارگذاری...
          </div>
        ) : list.length === 0 ? (
          <div className="text-center text-sm text-[var(--text-tertiary)] py-8">
            موردی یافت نشد
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPick(p)}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] active:bg-[var(--bg-secondary)]/40 text-start"
              >
                {/* Thumbnail */}
                <div className="w-14 h-14 flex-shrink-0 rounded-lg bg-[var(--bg-secondary)] overflow-hidden flex items-center justify-center">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Package size={20} className="text-[var(--text-tertiary)]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  {p.code && (
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums mt-0.5" dir="ltr">
                      {p.code}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showScanner && (
        <BarcodeScanner
          onDetect={handleBarcode}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}
