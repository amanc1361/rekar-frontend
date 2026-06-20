'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight, Save, AlertCircle, Navigation, Check, X, Clock,
} from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import {
  visitorGetCustomer,
  type VisitOutcome,
} from '@/features/visitor/api';
import { createVisitOffline } from '@/features/visitor/lib/offlineRepo';
import { useGeolocation } from '@/features/visitor/lib/useGeolocation';
import { getVisitorErrorMessage } from '@/features/visitor/lib/client';
import { cn } from '@/lib/utils';
import type { Customer } from '@/types/api';

const OUTCOMES: { value: VisitOutcome; label: string; color: string }[] = [
  { value: 'order_placed', label: 'سفارش گرفته شد', color: 'success' },
  { value: 'no_order', label: 'بدون سفارش', color: 'warning' },
  { value: 'not_present', label: 'حضور نداشت', color: 'default' },
  { value: 'rescheduled', label: 'به وقت دیگر موکول شد', color: 'info' },
  { value: 'cancelled', label: 'لغو شد', color: 'danger' },
];

export default function VisitorNewVisitPage() {
  return (
    <Suspense fallback={null}>
      <VisitorAuthGuard>
        {() => <NewVisitForm />}
      </VisitorAuthGuard>
    </Suspense>
  );
}

function NewVisitForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const customerId = sp.get('customer');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [outcome, setOutcome] = useState<VisitOutcome>('order_placed');
  const [notes, setNotes] = useState('');
  const [duration, setDuration] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const geo = useGeolocation(true); // auto-request on mount

  useEffect(() => {
    if (!customerId) {
      router.replace('/v/customers');
      return;
    }
    (async () => {
      try {
        const c = await visitorGetCustomer(customerId);
        setCustomer(c);
      } catch (e) {
        setError(getVisitorErrorMessage(e));
      }
    })();
  }, [customerId, router]);

  const handleSubmit = async () => {
    if (!customer) return;
    setError(null);
    setSubmitting(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      await createVisitOffline({
        customer_id: customer.id,
        visit_date: today,
        visit_time: time,
        outcome,
        notes: notes.trim() || undefined,
        duration_minutes: duration ? Number(duration) : undefined,
        latitude: geo.coords ? String(geo.coords.latitude) : undefined,
        longitude: geo.coords ? String(geo.coords.longitude) : undefined,
        accuracy_meters: geo.coords?.accuracy,
      }, customer.name);
      router.replace('/v/home');
    } catch (e) {
      setError(getVisitorErrorMessage(e));
      setSubmitting(false);
    }
  };

  if (!customer) {
    return (
      <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
        {error ?? 'در حال بارگذاری...'}
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-32">
      <header className="sticky top-0 z-30 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-5 py-3 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-1 -ms-1">
          <ArrowRight size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-[var(--text-tertiary)]">ثبت ویزیت برای</div>
          <h1 className="text-base font-bold truncate">{customer.name}</h1>
        </div>
      </header>

      <div className="px-5 py-4 space-y-4 max-w-md mx-auto">
        {/* GPS status card */}
        <GpsStatusCard geo={geo} />

        {/* Outcome picker */}
        <div>
          <label className="block text-sm font-medium mb-2">نتیجه ویزیت</label>
          <div className="space-y-2">
            {OUTCOMES.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => setOutcome(o.value)}
                className={cn(
                  'w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm transition-all',
                  outcome === o.value
                    ? 'border-[var(--primary)] bg-[var(--primary)]/10 font-semibold shadow-sm ring-1 ring-[var(--primary)]/20'
                    : 'border-[var(--border-primary)] bg-[var(--bg-primary)]',
                )}
              >
                <span>{o.label}</span>
                {outcome === o.value && <Check size={16} className="text-[var(--primary)]" />}
              </button>
            ))}
          </div>
        </div>

        {/* Duration (optional) */}
        <div>
          <label className="block text-sm font-medium mb-1.5 flex items-center gap-2">
            <Clock size={14} />
            مدت ویزیت (دقیقه - اختیاری)
          </label>
          <input
            type="number"
            inputMode="numeric"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="مثلاً 15"
            dir="ltr"
            className="w-full h-12 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base tabular-nums text-end"
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium mb-1.5">یادداشت (اختیاری)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="نکات مهم از این ویزیت..."
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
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
          className="w-full h-12 rounded-lg bg-[var(--primary)] text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
        >
          <Save size={16} />
          {submitting ? 'در حال ثبت...' : 'ثبت ویزیت'}
        </button>
      </div>
    </div>
  );
}

function GpsStatusCard({ geo }: { geo: ReturnType<typeof useGeolocation> }) {
  if (geo.coords) {
    return (
      <div className="flex items-start gap-3 p-3 rounded-lg bg-[var(--success-bg,#dcfce7)] border border-[var(--success,#15803d)]/30">
        <Navigation size={16} className="text-[var(--success,#15803d)] flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-[var(--success,#15803d)]">
            موقعیت GPS دریافت شد
          </div>
          <div className="text-xs text-[var(--text-tertiary)] mt-0.5 tabular-nums" dir="ltr">
            {geo.coords.latitude.toFixed(6)}, {geo.coords.longitude.toFixed(6)} · ±{geo.coords.accuracy}m
          </div>
        </div>
        <button
          onClick={geo.request}
          className="text-xs text-[var(--text-tertiary)] underline"
        >
          به‌روزرسانی
        </button>
      </div>
    );
  }

  if (geo.loading) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--bg-secondary)] text-sm text-[var(--text-secondary)]">
        <Navigation size={14} className="animate-pulse" />
        در حال دریافت GPS...
      </div>
    );
  }

  if (geo.error) {
    return (
      <div className="flex items-start gap-2 p-3 rounded-lg bg-[var(--warning-bg,#fef3c7)] text-[var(--warning,#b45309)] text-sm">
        <X size={14} className="flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="font-medium text-xs">{geo.error}</div>
          <button onClick={geo.request} className="text-xs underline mt-1">
            تلاش مجدد
          </button>
          <span className="text-xs text-[var(--text-tertiary)] mr-2">
            (ویزیت بدون GPS هم قابل ثبت است)
          </span>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={geo.request}
      className="w-full flex items-center justify-center gap-2 p-3 rounded-lg border border-dashed border-[var(--border-primary)] text-sm"
    >
      <Navigation size={14} />
      دریافت موقعیت GPS
    </button>
  );
}
