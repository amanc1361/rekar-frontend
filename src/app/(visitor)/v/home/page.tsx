'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, FileText, FilePlus, Plus, TrendingUp } from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { VisitorBottomNav } from '@/features/visitor/components/VisitorBottomNav';
import { visitorListMyDocuments } from '@/features/visitor/api';
import { toFa, formatNumber } from '@/lib/utils';
import type { SalesDocument } from '@/types/api';

export default function VisitorHomePage() {
  return (
    <VisitorAuthGuard>
      {(agent) => <HomeContent agentName={agent.name} agentCode={agent.code} />}
    </VisitorAuthGuard>
  );
}

function HomeContent({ agentName, agentCode }: { agentName: string; agentCode: string }) {
  const [docs, setDocs] = useState<SalesDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await visitorListMyDocuments({ limit: 100 });
        if (!cancelled) setDocs(data);
      } catch {
        // ignore — guard handles re-auth
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // امروز
  const today = new Date().toISOString().slice(0, 10);
  const todayDocs = docs.filter((d) => d.document_date?.startsWith(today));
  const todayInvoices = todayDocs.filter((d) => d.document_type === 'invoice');
  const todayQuotes = todayDocs.filter((d) => d.document_type === 'quote');
  const todayTotal = todayDocs.reduce((s, d) => s + (Number(d.total_amount) || 0), 0);

  // پنج فاکتور اخیر
  const recent = docs.slice(0, 5);

  return (
    <div className="min-h-dvh pb-20">
      {/* Header */}
      <header className="bg-[var(--primary)] text-white px-5 py-6">
        <div className="text-sm opacity-90">سلام،</div>
        <div className="text-xl font-bold mt-1">{agentName}</div>
        <div className="text-xs opacity-80 mt-1 tabular-nums" dir="ltr">
          {agentCode}
        </div>
      </header>

      <div className="px-5 -mt-4 space-y-4">
        {/* Today stats */}
        <div className="bg-[var(--bg-primary)] rounded-xl shadow-sm border border-[var(--border-primary)] p-4">
          <div className="text-xs text-[var(--text-tertiary)] flex items-center gap-1 mb-3">
            <TrendingUp size={12} />
            عملکرد امروز
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="فاکتور" value={toFa(todayInvoices.length)} />
            <Stat label="پیش‌فاکتور" value={toFa(todayQuotes.length)} />
            <Stat label="مبلغ" value={`${formatNumber(todayTotal)}`} small />
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/v/customers"
            className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-primary)] active:scale-[0.97] transition"
          >
            <div className="w-12 h-12 rounded-full bg-[var(--info-bg,#dbeafe)] flex items-center justify-center">
              <Users size={20} className="text-[var(--info,#1e40af)]" />
            </div>
            <span className="text-sm font-medium">مشتری‌ها</span>
          </Link>

          <Link
            href="/v/customers/new"
            className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-primary)] active:scale-[0.97] transition"
          >
            <div className="w-12 h-12 rounded-full bg-[var(--success-bg,#dcfce7)] flex items-center justify-center">
              <Plus size={20} className="text-[var(--success,#15803d)]" />
            </div>
            <span className="text-sm font-medium">مشتری جدید</span>
          </Link>

          <Link
            href="/v/documents?type=invoice"
            className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-primary)] active:scale-[0.97] transition"
          >
            <div className="w-12 h-12 rounded-full bg-[var(--warning-bg,#fef3c7)] flex items-center justify-center">
              <FileText size={20} className="text-[var(--warning,#b45309)]" />
            </div>
            <span className="text-sm font-medium">فاکتورها</span>
          </Link>

          <Link
            href="/v/documents?type=quote"
            className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-primary)] active:scale-[0.97] transition"
          >
            <div className="w-12 h-12 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center">
              <FilePlus size={20} className="text-[var(--text-primary)]" />
            </div>
            <span className="text-sm font-medium">پیش‌فاکتورها</span>
          </Link>
        </div>

        {/* Recent docs */}
        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-primary)]">
            <h2 className="text-sm font-semibold">آخرین سفارش‌ها</h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--text-tertiary)]">
              در حال بارگذاری...
            </div>
          ) : recent.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-tertiary)]">
              هنوز سفارشی ثبت نکرده‌اید
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-primary)]">
              {recent.map((d) => (
                <Link
                  key={d.id}
                  href={`/v/documents/${d.id}`}
                  className="flex items-center justify-between px-4 py-3 active:bg-[var(--bg-secondary)]/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {(d as { customer_name?: string }).customer_name ?? '—'}
                    </div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      {d.document_type === 'invoice' ? 'فاکتور' : 'پیش‌فاکتور'} #
                      {toFa(d.document_number)}
                    </div>
                  </div>
                  <div className="text-sm font-bold tabular-nums">
                    {formatNumber(d.total_amount)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <VisitorBottomNav />
    </div>
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="text-center">
      <div className={small ? 'text-sm font-bold tabular-nums' : 'text-xl font-bold tabular-nums'}>
        {value}
      </div>
      <div className="text-xs text-[var(--text-tertiary)] mt-1">{label}</div>
    </div>
  );
}
