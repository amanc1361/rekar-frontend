'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wallet, Settings, Plus, ChevronDown, Eye, AlertCircle, CheckCircle2, XCircle, X, Save, Layers, Calculator } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  updateFxSettingsAction, cancelFxRevaluationAction,
} from '@/features/accounting/actions';
import type {
  FxRevaluation, CurrencyBalance, FxSettings,
} from '@/features/accounting/api';
import type { FiscalYearAccounting, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
  selectedFyId: string;
  revaluations: FxRevaluation[];
  balances: CurrencyBalance[];
  settings: FxSettings;
  accounts: LedgerAccount[];
};

export function FxClient({
  tenantId, fiscalYears, selectedFyId, revaluations, balances, settings, accounts,
}: Props) {
  const router = useRouter();
  const [showSettings, setShowSettings] = useState(false);

  const handleFyChange = (fyId: string) => {
    router.push(`/tenants/${tenantId}/accounting/fx?fy=${fyId}`);
  };

  // group balances by currency
  const balancesByCurrency = balances.reduce((acc, b) => {
    if (!acc[b.currency_code]) acc[b.currency_code] = [];
    acc[b.currency_code].push(b);
    return acc;
  }, {} as Record<string, CurrencyBalance[]>);

  const settingsReady = settings.fx_gain_account_id && settings.fx_loss_account_id;

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تجدید ارزیابی ارز (FX Revaluation)
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            محاسبه سود/زیان تسعیر ارز در پایان دوره
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/accounting/currencies`}>
            <Button variant="ghost" iconStart={<Layers size={14} />}>
              مدیریت نرخ‌ها
            </Button>
          </Link>
          <Button variant="ghost" iconStart={<Settings size={14} />} onClick={() => setShowSettings(!showSettings)}>
            تنظیمات FX
          </Button>
          {settingsReady && balances.length > 0 && (
            <Link href={`/tenants/${tenantId}/accounting/fx/revaluations/new?fy=${selectedFyId}`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>
                تجدید ارزیابی
              </Button>
            </Link>
          )}
        </div>
      </div>

      {!settingsReady && (
        <Alert variant="warning">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">حساب‌های سود/زیان تسعیر تنظیم نشده‌اند</p>
              <p className="text-xs mt-1">
                برای اجرای تجدید ارزیابی، ابتدا دو حساب «سود تسعیر ارز» و «زیان تسعیر ارز» را در تنظیمات FX انتخاب کنید.
              </p>
            </div>
          </div>
        </Alert>
      )}

      {/* تنظیمات FX */}
      {showSettings && (
        <Card>
          <CardContent className="p-4">
            <FxSettingsForm
              tenantId={tenantId}
              settings={settings}
              accounts={accounts}
              onSaved={() => { setShowSettings(false); router.refresh(); }}
              onCancel={() => setShowSettings(false)}
            />
          </CardContent>
        </Card>
      )}

      {/* فیلتر دوره مالی */}
      <Card>
        <CardContent className="p-4">
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">دوره مالی</label>
          <div className="relative max-w-md">
            <select
              value={selectedFyId} onChange={(e) => handleFyChange(e.target.value)}
              className="w-full h-9 px-3 pr-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none"
            >
              {fiscalYears.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}{y.status === 'closed' ? ' — بسته' : ''}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none" />
          </div>
        </CardContent>
      </Card>

      {/* مانده‌های ارزی فعلی */}
      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <Wallet size={16} />
              مانده‌های ارزی فعلی
              <Badge variant="default">{toFa(balances.length)}</Badge>
            </h3>
          </div>
          {balances.length === 0 ? (
            <div className="p-12 text-center">
              <Wallet size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
              <h3 className="font-semibold text-[var(--text-primary)] mb-1">حساب ارزی یافت نشد</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                در این بازه، هیچ حساب با مانده غیرریالی ثبت نشده است
              </p>
            </div>
          ) : (
            <div>
              {Object.entries(balancesByCurrency).map(([curCode, items]) => (
                <div key={curCode}>
                  <div className="px-5 py-2 bg-[var(--bg-secondary)] border-b border-[var(--border-primary)]">
                    <span className="font-mono font-semibold">{curCode}</span>
                    <span className="text-xs text-[var(--text-tertiary)] mr-2">
                      ({toFa(items.length)} حساب)
                    </span>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-4 py-2 text-start">حساب</th>
                        <th className="px-4 py-2 text-end">مانده ارزی</th>
                        <th className="px-4 py-2 text-end">معادل ریال</th>
                        <th className="px-4 py-2 text-end">نرخ متوسط</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((b) => (
                        <tr key={b.account_id + b.currency_code} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                          <td className="px-4 py-2.5">
                            <span className="font-mono text-xs text-[var(--text-tertiary)] ml-2">{b.account_code}</span>
                            <span>{b.account_name}</span>
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                            {formatNumber(b.fc_balance)} {curCode}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums">
                            {formatNumber(b.irr_balance)}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-xs text-[var(--text-tertiary)]">
                            {formatNumber(b.avg_rate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* تاریخچه تجدید ارزیابی */}
      {revaluations.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b border-[var(--border-primary)]">
              <h3 className="font-semibold flex items-center gap-2">
                <Calculator size={16} />
                تاریخچه تجدید ارزیابی
                <Badge variant="default">{toFa(revaluations.length)}</Badge>
              </h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-2 text-start">تاریخ</th>
                  <th className="px-4 py-2 text-end">سود تسعیر</th>
                  <th className="px-4 py-2 text-end">زیان تسعیر</th>
                  <th className="px-4 py-2 text-end">خالص</th>
                  <th className="px-4 py-2 text-start w-28">وضعیت</th>
                  <th className="px-4 py-2 text-end w-32"></th>
                </tr>
              </thead>
              <tbody>
                {revaluations.map((rev) => (
                  <RevaluationRow key={rev.id} tenantId={tenantId} rev={rev} />
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function RevaluationRow({ tenantId, rev }: { tenantId: string; rev: FxRevaluation }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const statusMeta = {
    pending:   { label: 'در انتظار', variant: 'warning' as const, icon: AlertCircle },
    executed:  { label: 'اجرا شده', variant: 'success' as const, icon: CheckCircle2 },
    cancelled: { label: 'لغو شده',  variant: 'danger'  as const, icon: XCircle },
  }[rev.status] || { label: rev.status, variant: 'default' as const, icon: AlertCircle };

  const handleCancel = async () => {
    if (!await confirmAction('این تجدید ارزیابی لغو شود؟')) return;
    startTransition(async () => {
      const r = await cancelFxRevaluationAction(tenantId, rev.id);
      if (r.status === 'success') router.refresh();
    });
  };

  const net = parseFloat(rev.net_amount) || 0;

  return (
    <tr className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
      <td className="px-4 py-2.5 text-xs tabular-nums" dir="ltr">
        {formatIsoJalali(rev.revaluation_date)}
      </td>
      <td className="px-4 py-2.5 text-end tabular-nums text-[var(--success)]">
        {formatNumber(rev.total_gain)}
      </td>
      <td className="px-4 py-2.5 text-end tabular-nums text-[var(--danger)]">
        {formatNumber(rev.total_loss)}
      </td>
      <td className={`px-4 py-2.5 text-end tabular-nums font-semibold ${net >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
        {formatNumber(rev.net_amount)}
      </td>
      <td className="px-4 py-2.5">
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center justify-end gap-1">
          {rev.journal_entry_id && (
            <Link href={`/tenants/${tenantId}/accounting/journal/${rev.journal_entry_id}`}>
              <Button variant="ghost" size="sm" iconStart={<Eye size={11} />}>سند</Button>
            </Link>
          )}
          {rev.status === 'pending' && (
            <Button variant="ghost" size="sm" iconStart={<XCircle size={11} />} onClick={handleCancel} disabled={pending}>
              لغو
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

// ── FX Settings Form ────────────────────────────────────────

function FxSettingsForm({
  tenantId, settings, accounts, onSaved, onCancel,
}: {
  tenantId: string;
  settings: FxSettings;
  accounts: LedgerAccount[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [gainAcc, setGainAcc] = useState(settings.fx_gain_account_id || '');
  const [lossAcc, setLossAcc] = useState(settings.fx_loss_account_id || '');
  const [rateSource, setRateSource] = useState(settings.rate_source);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const revenueAccounts = accounts.filter((a) => a.account_type === 'revenue');
  const expenseAccounts = accounts.filter((a) => a.account_type === 'expense');

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const r = await updateFxSettingsAction(tenantId, {
        fx_gain_account_id: gainAcc || null,
        fx_loss_account_id: lossAcc || null,
        rate_source: rateSource,
      });
      if (r.status === 'error') { setError(r.message); return; }
      onSaved();
    });
  };

  return (
    <div className="space-y-3">
      <h3 className="font-semibold flex items-center gap-2">
        <Settings size={16} />
        تنظیمات حسابداری ارزی
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            حساب سود تسعیر ارز <span className="text-[var(--text-tertiary)]">(درآمد)</span>
          </label>
          <select
            value={gainAcc} onChange={(e) => setGainAcc(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="">— انتخاب کنید —</option>
            {revenueAccounts.map((a) => (
              <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            حساب زیان تسعیر ارز <span className="text-[var(--text-tertiary)]">(هزینه)</span>
          </label>
          <select
            value={lossAcc} onChange={(e) => setLossAcc(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          >
            <option value="">— انتخاب کنید —</option>
            {expenseAccounts.map((a) => (
              <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-xs text-[var(--text-tertiary)] mb-1">منبع نرخ ارز</label>
        <select
          value={rateSource} onChange={(e) => setRateSource(e.target.value as any)}
          disabled={pending}
          className="w-full max-w-xs h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
        >
          <option value="manual">دستی</option>
          <option value="cbi">بانک مرکزی (CBI)</option>
          <option value="tgju">طلا و جواهر (TGJU)</option>
        </select>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending} iconStart={<X size={14} />}>
          انصراف
        </Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending} iconStart={<Save size={14} />}>
          ذخیره تنظیمات
        </Button>
      </div>
    </div>
  );
}
