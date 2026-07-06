'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogOut, User, Briefcase, Code2, AlertCircle, Database } from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { VisitorBottomNav } from '@/features/visitor/components/VisitorBottomNav';
import { visitorLogout } from '@/features/visitor/api';
import { clearVisitorSession } from '@/features/visitor/lib/session';
import { clearAllCache } from '@/features/visitor/lib/offlineRepo';
import { useAutoSync } from '@/features/visitor/lib/useOffline';
import { toFa } from '@/lib/utils';

const AGENT_TYPE_LABELS: Record<string, string> = {
  visitor: 'ویزیتور',
  sales_rep: 'فروشنده',
  marketer: 'بازاریاب',
};

export default function VisitorMePage() {
  return (
    <VisitorAuthGuard>
      {(agent) => <MeContent agent={agent} />}
    </VisitorAuthGuard>
  );
}

function MeContent({
  agent,
}: {
  agent: { name: string; code: string; agent_type: string };
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const sync = useAutoSync();

  const handleLogout = async () => {
    if (!await confirmAction('آیا می‌خواهید از حساب خود خارج شوید؟ همه داده‌های محلی پاک می‌شوند.')) return;
    setLoading(true);
    try {
      await visitorLogout();
    } catch {
      // ignore — حتی اگر api fail شود، session local را پاک می‌کنیم
    }
    clearVisitorSession();
    try {
      await clearAllCache();
    } catch {
      // ignore
    }
    router.replace('/v/login');
  };

  return (
    <div className="min-h-dvh pb-20">
      <header className="bg-[var(--primary)] text-white px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center">
            <User size={24} />
          </div>
          <div className="min-w-0">
            <div className="font-bold truncate">{agent.name}</div>
            <div className="text-xs opacity-80 mt-0.5">
              {AGENT_TYPE_LABELS[agent.agent_type] ?? agent.agent_type}
            </div>
          </div>
        </div>
      </header>

      <div className="px-5 py-4 space-y-3">
        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] divide-y divide-[var(--border-primary)]">
          <Row icon={<Briefcase size={16} />} label="نقش">
            {AGENT_TYPE_LABELS[agent.agent_type] ?? agent.agent_type}
          </Row>
          <Row icon={<Code2 size={16} />} label="کد agent">
            <span dir="ltr" className="tabular-nums">{agent.code}</span>
          </Row>
        </div>

        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold flex items-center gap-2">
              <Database size={14} className="text-[var(--text-tertiary)]" />
              همگام‌سازی
            </div>
            {sync.online ? (
              <span className="text-xs text-[var(--success,#15803d)]">آنلاین</span>
            ) : (
              <span className="text-xs text-[var(--warning,#b45309)]">آفلاین</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-tertiary)]">آیتم‌های منتظر</span>
            <span className="tabular-nums font-medium">{toFa(sync.pendingCount)}</span>
          </div>
          {sync.pendingCount > 0 && sync.online && (
            <button
              onClick={sync.triggerSync}
              disabled={sync.syncing}
              className="w-full mt-2 text-xs h-9 rounded-lg bg-[var(--primary)] text-white font-medium active:scale-95 disabled:opacity-50"
            >
              {sync.syncing ? 'در حال همگام‌سازی...' : 'همگام‌سازی الان'}
            </button>
          )}
          {sync.pendingCount > 0 && (
            <Link
              href="/v/conflicts"
              className="block w-full mt-2 text-xs h-9 rounded-lg border border-[var(--border-primary)] font-medium flex items-center justify-center"
            >
              مدیریت آیتم‌ها
            </Link>
          )}
        </div>

        <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] p-4 space-y-2">
          <div className="flex items-start gap-2 text-xs text-[var(--text-tertiary)]">
            <AlertCircle size={14} />
            <span>
              برای تغییر رمز عبور یا اعتبار حساب، با مدیر شرکت تماس بگیرید.
            </span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          disabled={loading}
          className="w-full h-12 rounded-lg bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)] font-medium flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <LogOut size={16} />
          {loading ? 'در حال خروج...' : 'خروج از حساب'}
        </button>
      </div>

      <VisitorBottomNav />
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
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="text-[var(--text-tertiary)]">{icon}</span>
      <div className="text-xs text-[var(--text-tertiary)]">{label}</div>
      <div className="flex-1 text-end text-sm font-medium">{children}</div>
    </div>
  );
}
