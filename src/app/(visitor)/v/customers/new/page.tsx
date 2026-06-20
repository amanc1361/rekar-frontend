'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Save, AlertCircle } from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { createCustomerOffline } from '@/features/visitor/lib/offlineRepo';
import { getVisitorErrorMessage } from '@/features/visitor/lib/client';

export default function VisitorNewCustomerPage() {
  return (
    <VisitorAuthGuard>
      {() => <NewCustomerForm />}
    </VisitorAuthGuard>
  );
}

function NewCustomerForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalID, setNationalID] = useState('');
  const [economicID, setEconomicID] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('نام مشتری الزامی است');
      return;
    }
    setLoading(true);
    try {
      const created = await createCustomerOffline({
        name: name.trim(),
        phone: phone.trim() || undefined,
        national_id: nationalID.trim() || undefined,
        economic_id: economicID.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      router.replace(`/v/customers/${created.id}`);
    } catch (err) {
      setError(getVisitorErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-[var(--bg-primary)] border-b border-[var(--border-primary)] px-5 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 -ms-1 text-[var(--text-secondary)]"
        >
          <ArrowRight size={20} />
        </button>
        <h1 className="text-lg font-bold">مشتری جدید</h1>
      </header>

      <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4 max-w-md mx-auto">
        <Field label="نام مشتری *" required>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="نام شخص یا فروشگاه"
            className="w-full h-12 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base"
            disabled={loading}
          />
        </Field>

        <Field label="شماره تماس">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="09xxxxxxxxx"
            dir="ltr"
            className="w-full h-12 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base tabular-nums"
            disabled={loading}
          />
        </Field>

        <Field label="کد ملی / شناسه ملی">
          <input
            value={nationalID}
            onChange={(e) => setNationalID(e.target.value)}
            dir="ltr"
            className="w-full h-12 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base tabular-nums"
            disabled={loading}
          />
        </Field>

        <Field label="کد اقتصادی">
          <input
            value={economicID}
            onChange={(e) => setEconomicID(e.target.value)}
            dir="ltr"
            className="w-full h-12 px-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base tabular-nums"
            disabled={loading}
          />
        </Field>

        <Field label="آدرس">
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            disabled={loading}
          />
        </Field>

        <Field label="یادداشت">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            disabled={loading}
          />
        </Field>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)] text-sm">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-lg bg-[var(--primary)] text-white font-medium text-base flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
        >
          <Save size={18} />
          {loading ? 'در حال ثبت...' : 'ثبت مشتری'}
        </button>
      </form>
    </div>
  );
}

function Field({
  label, children, required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">
        {label}
        {required && <span className="text-[var(--danger,#b91c1c)] mr-1">*</span>}
      </label>
      {children}
    </div>
  );
}
