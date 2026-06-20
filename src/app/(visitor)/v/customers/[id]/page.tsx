'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  ArrowRight, Phone, MapPin, FilePlus, FileText, Hash, ClipboardCheck, Navigation,
} from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { visitorGetCustomer, visitorUpdateCustomerLocation } from '@/features/visitor/api';
import { useGeolocation } from '@/features/visitor/lib/useGeolocation';
import { getVisitorErrorMessage } from '@/features/visitor/lib/client';
import type { Customer } from '@/types/api';

// Map only renders client-side
const MapView = dynamic(
  () => import('@/features/visitor/components/MapView').then((m) => m.MapView),
  { ssr: false, loading: () => <div className="h-48 bg-[var(--bg-secondary)] rounded-lg" /> },
);

type PageProps = { params: Promise<{ id: string }> };

export default function VisitorCustomerDetailPage({ params }: PageProps) {
  const { id } = use(params);
  return (
    <VisitorAuthGuard>
      {() => <CustomerDetail customerId={id} />}
    </VisitorAuthGuard>
  );
}

function CustomerDetail({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingLocation, setSavingLocation] = useState(false);
  const geo = useGeolocation();

  const refresh = async () => {
    try {
      const c = await visitorGetCustomer(customerId);
      setCustomer(c);
    } catch (e) {
      setError(getVisitorErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  const handleSaveLocation = async () => {
    if (!geo.coords || !customer) return;
    setSavingLocation(true);
    try {
      await visitorUpdateCustomerLocation(
        customer.id,
        String(geo.coords.latitude),
        String(geo.coords.longitude),
      );
      await refresh();
    } catch (e) {
      setError(getVisitorErrorMessage(e));
    } finally {
      setSavingLocation(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">در حال بارگذاری...</div>;
  }
  if (error || !customer) {
    return (
      <div className="p-8 text-center text-sm text-[var(--danger,#b91c1c)]">
        {error ?? 'مشتری یافت نشد'}
      </div>
    );
  }

  const customerLat = customer.latitude ? Number(customer.latitude) : null;
  const customerLng = customer.longitude ? Number(customer.longitude) : null;
  const hasLocation = customerLat !== null && customerLng !== null;

  return (
    <div className="min-h-dvh pb-32">
      <header className="bg-[var(--primary)] text-white px-5 py-5 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-1 -ms-1">
          <ArrowRight size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-xs opacity-80">مشتری</div>
          <h1 className="text-lg font-bold truncate">{customer.name}</h1>
        </div>
      </header>

      <div className="px-5 py-4 space-y-4">
        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] divide-y divide-[var(--border-primary)]">
          {customer.code && (
            <Row icon={<Hash size={16} />} label="کد">
              <span dir="ltr" className="tabular-nums">{customer.code}</span>
            </Row>
          )}
          {customer.phone && (
            <a href={`tel:${customer.phone}`} className="block">
              <Row icon={<Phone size={16} />} label="تلفن">
                <span dir="ltr" className="tabular-nums text-[var(--info,#1e40af)]">
                  {customer.phone}
                </span>
              </Row>
            </a>
          )}
          {customer.address && (
            <Row icon={<MapPin size={16} />} label="آدرس">
              <span className="text-xs leading-relaxed">{customer.address}</span>
            </Row>
          )}
        </div>

        {hasLocation ? (
          <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center justify-between gap-2">
              <div className="text-sm font-semibold flex items-center gap-2">
                <Navigation size={14} className="text-[var(--success,#15803d)]" />
                موقعیت ثبت‌شده
              </div>
              <button
                onClick={() => {
                  if (geo.coords) {
                    void handleSaveLocation();
                  } else {
                    geo.request();
                  }
                }}
                className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                به‌روزرسانی
              </button>
            </div>
            <MapView
              center={[customerLat!, customerLng!]}
              zoom={16}
              height="200px"
              markers={[
                {
                  id: 'customer',
                  lat: customerLat!,
                  lng: customerLng!,
                  label: customer.name,
                },
              ]}
            />
          </div>
        ) : (
          <div className="bg-[var(--bg-primary)] rounded-xl border border-dashed border-[var(--border-primary)] p-4 text-center">
            <Navigation size={24} className="mx-auto text-[var(--text-tertiary)] mb-2" />
            <div className="text-sm font-medium mb-1">موقعیتی ثبت نشده</div>
            <div className="text-xs text-[var(--text-tertiary)] mb-3">
              می‌توانید موقعیت ثابت این مشتری را برای ویزیت‌های بعدی ذخیره کنید
            </div>
            {geo.coords ? (
              <button
                onClick={handleSaveLocation}
                disabled={savingLocation}
                className="px-4 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium active:scale-95"
              >
                {savingLocation ? 'در حال ذخیره...' : 'ثبت موقعیت فعلی'}
              </button>
            ) : (
              <button
                onClick={geo.request}
                disabled={geo.loading}
                className="px-4 py-2 rounded-lg border border-[var(--border-primary)] text-sm active:scale-95"
              >
                {geo.loading ? 'در حال دریافت GPS...' : 'دریافت موقعیت GPS'}
              </button>
            )}
            {geo.error && (
              <div className="mt-2 text-xs text-[var(--danger,#b91c1c)]">{geo.error}</div>
            )}
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-[var(--bg-primary)] border-t border-[var(--border-primary)] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-3 gap-2">
          <Link
            href={`/v/visits/new?customer=${customer.id}`}
            className="flex flex-col items-center justify-center gap-1 h-14 rounded-lg border border-[var(--border-primary)] text-xs font-medium active:scale-95"
          >
            <ClipboardCheck size={16} />
            ثبت ویزیت
          </Link>
          <Link
            href={`/v/new-quote/${customer.id}`}
            className="flex flex-col items-center justify-center gap-1 h-14 rounded-lg border border-[var(--border-primary)] text-xs font-medium active:scale-95"
          >
            <FilePlus size={16} />
            پیش‌فاکتور
          </Link>
          <Link
            href={`/v/new-invoice/${customer.id}`}
            className="flex flex-col items-center justify-center gap-1 h-14 rounded-lg bg-[var(--primary)] text-white text-xs font-medium active:scale-95"
          >
            <FileText size={16} />
            فاکتور
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({
  icon, label, children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <span className="text-[var(--text-tertiary)] mt-0.5">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-[var(--text-tertiary)]">{label}</div>
        <div className="text-sm mt-0.5">{children}</div>
      </div>
    </div>
  );
}
