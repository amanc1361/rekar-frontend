'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { MapPin, Calendar, ListChecks, TrendingUp, AlertCircle } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { listVisitsAction } from '@/features/agents/actions';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { toFa, cn } from '@/lib/utils';
import type { SalesAgent, VisitLog, VisitOutcome } from '@/types/api';
import type { MapMarker } from '@/features/visitor/components/MapView';

import 'leaflet/dist/leaflet.css';

const MapView = dynamic(
  () => import('@/features/visitor/components/MapView').then((m) => m.MapView),
  { ssr: false, loading: () => <div className="h-96 bg-[var(--bg-secondary)] rounded-lg animate-pulse" /> },
);

type Props = {
  tenantId: string;
  agent: SalesAgent;
  initialVisits: VisitLog[];
  initialFrom: string;
  initialTo: string;
};

const OUTCOME_LABELS: Record<VisitOutcome, string> = {
  order_placed: 'سفارش گرفته شد',
  no_order: 'بدون سفارش',
  not_present: 'حضور نداشت',
  rescheduled: 'موکول شد',
  cancelled: 'لغو شد',
};

const OUTCOME_COLORS: Record<VisitOutcome, MapMarker['color']> = {
  order_placed: 'success',
  no_order: 'warning',
  not_present: 'danger',
  rescheduled: 'primary',
  cancelled: 'danger',
};

export function VisitsMapClient({
  tenantId, agent, initialVisits, initialFrom, initialTo,
}: Props) {
  const router = useRouter();
  const [visits, setVisits] = useState<VisitLog[]>(initialVisits);
  const [fromDate, setFromDate] = useState(initialFrom);
  const [toDate, setToDate] = useState(initialTo);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [drawPath, setDrawPath] = useState(true);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await listVisitsAction(tenantId, {
        agent_id: agent.id,
        from_date: fromDate,
        to_date: toDate,
      });
      if (r.status === 'success') {
        setVisits(r.data);
      } else {
        setError(r.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // filter visits by selected date
  const filteredVisits = selectedDate
    ? visits.filter((v) => v.visit_date === selectedDate)
    : visits;

  // visits با GPS
  const visitsWithGps = filteredVisits.filter((v) => v.latitude && v.longitude);

  // group by date for sidebar
  const byDate = visits.reduce<Record<string, VisitLog[]>>((acc, v) => {
    acc[v.visit_date] = acc[v.visit_date] || [];
    acc[v.visit_date].push(v);
    return acc;
  }, {});
  const dateKeys = Object.keys(byDate).sort((a, b) => b.localeCompare(a));

  // markers (با ترتیب زمانی برای path)
  const markers: MapMarker[] = visitsWithGps
    .sort((a, b) => {
      const ta = `${a.visit_date} ${a.visit_time ?? '00:00'}`;
      const tb = `${b.visit_date} ${b.visit_time ?? '00:00'}`;
      return ta.localeCompare(tb);
    })
    .map((v, idx) => ({
      id: v.id,
      lat: Number(v.latitude),
      lng: Number(v.longitude),
      label: `${toFa(idx + 1)}. ${v.customer_name}`,
      color: OUTCOME_COLORS[v.outcome],
    }));

  // stats
  const totalVisits = filteredVisits.length;
  const ordersPlaced = filteredVisits.filter((v) => v.outcome === 'order_placed').length;
  const conversionPct = totalVisits > 0 ? Math.round((ordersPlaced / totalVisits) * 100) : 0;
  const noGpsCount = filteredVisits.length - visitsWithGps.length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">
            نقشه ویزیت‌های {agent.full_name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            رصد فعالیت ویزیتور با موقعیت GPS
          </p>
        </div>
        <Button variant="ghost" onClick={() => router.back()}>
          بازگشت
        </Button>
      </div>

      {error && <Alert variant="danger"><AlertCircle size={12} />{error}</Alert>}

      {/* Date range filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-end gap-3 flex-wrap">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">از تاریخ</label>
              <JalaliDateInput
                value={fromDate}
                onChange={(value) => setFromDate(value)}
                className="h-9 px-3 rounded-lg border border-[var(--border-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">تا تاریخ</label>
              <JalaliDateInput
                value={toDate}
                onChange={(value) => setToDate(value)}
                className="h-9 px-3 rounded-lg border border-[var(--border-primary)] text-sm"
              />
            </div>
            <Button variant="primary" onClick={handleRefresh} loading={loading}>
              اعمال فیلتر
            </Button>
            <label className="flex items-center gap-2 cursor-pointer mr-auto">
              <input
                type="checkbox"
                checked={drawPath}
                onChange={(e) => setDrawPath(e.target.checked)}
              />
              <span className="text-sm">نمایش مسیر</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={<ListChecks size={16} />} label="کل ویزیت" value={toFa(totalVisits)} />
        <StatCard icon={<TrendingUp size={16} />} label="سفارش گرفته‌شده" value={toFa(ordersPlaced)} />
        <StatCard
          icon={<TrendingUp size={16} />}
          label="نرخ تبدیل"
          value={`${toFa(conversionPct)}٪`}
        />
        <StatCard
          icon={<MapPin size={16} />}
          label="بدون GPS"
          value={toFa(noGpsCount)}
          tone={noGpsCount > 0 ? 'warning' : 'default'}
        />
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-4">
        {/* Map */}
        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] overflow-hidden">
          {markers.length > 0 ? (
            <MapView
              height="500px"
              markers={markers}
              drawPath={drawPath}
              onMarkerClick={(id) => {
                // اسکرول به visit در sidebar
                const el = document.getElementById(`visit-${id}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
            />
          ) : (
            <div className="h-[500px] flex flex-col items-center justify-center gap-2 text-[var(--text-tertiary)]">
              <MapPin size={48} />
              <div className="text-sm">هیچ ویزیتی با GPS در بازه‌ی انتخابی نیست</div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {dateKeys.length === 0 ? (
            <div className="text-center text-sm text-[var(--text-tertiary)] py-8">
              ویزیتی ثبت نشده
            </div>
          ) : (
            dateKeys.map((date) => (
              <DateGroup
                key={date}
                date={date}
                visits={byDate[date]}
                isSelected={selectedDate === date}
                onClick={() => setSelectedDate(selectedDate === date ? null : date)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon, label, value, tone = 'default',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: 'default' | 'warning';
}) {
  return (
    <div
      className={cn(
        'p-3 rounded-xl border',
        tone === 'warning'
          ? 'bg-[var(--warning-bg,#fef3c7)]/40 border-[var(--warning,#b45309)]/30'
          : 'bg-[var(--bg-primary)] border-[var(--border-primary)]',
      )}
    >
      <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)] mb-1">
        {icon}
        {label}
      </div>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
    </div>
  );
}

function DateGroup({
  date, visits, isSelected, onClick,
}: {
  date: string;
  visits: VisitLog[];
  isSelected: boolean;
  onClick: () => void;
}) {
  const orderCount = visits.filter((v) => v.outcome === 'order_placed').length;
  return (
    <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] overflow-hidden">
      <button
        onClick={onClick}
        className={cn(
          'w-full px-3 py-2 flex items-center justify-between text-start',
          isSelected
            ? 'bg-[var(--primary)]/10 border-b border-[var(--border-primary)]'
            : 'hover:bg-[var(--bg-secondary)]/40',
        )}
      >
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-[var(--text-tertiary)]" />
          <span className="text-sm font-medium">{formatIsoJalali(date)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge size="sm">{toFa(visits.length)}</Badge>
          {orderCount > 0 && (
            <Badge variant="success" size="sm">
              {toFa(orderCount)} سفارش
            </Badge>
          )}
        </div>
      </button>
      {isSelected && (
        <div className="divide-y divide-[var(--border-primary)]">
          {visits.map((v) => (
            <VisitRow key={v.id} visit={v} />
          ))}
        </div>
      )}
    </div>
  );
}

function VisitRow({ visit }: { visit: VisitLog }) {
  const hasGps = visit.latitude && visit.longitude;
  return (
    <div id={`visit-${visit.id}`} className="px-3 py-2 text-xs">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{visit.customer_name}</div>
          <div className="flex items-center gap-2 mt-1 text-[var(--text-tertiary)]">
            {visit.visit_time && (
              <span className="tabular-nums" dir="ltr">{visit.visit_time}</span>
            )}
            <Badge
              variant={visit.outcome === 'order_placed' ? 'success' : 'default'}
              size="sm"
            >
              {OUTCOME_LABELS[visit.outcome]}
            </Badge>
          </div>
          {visit.notes && (
            <div className="text-[var(--text-secondary)] mt-1 line-clamp-2">
              {visit.notes}
            </div>
          )}
        </div>
        {hasGps ? (
          <MapPin size={12} className="text-[var(--success,#15803d)] flex-shrink-0 mt-0.5" />
        ) : (
          <MapPin size={12} className="text-[var(--text-tertiary)] flex-shrink-0 mt-0.5 opacity-40" />
        )}
      </div>
    </div>
  );
}
