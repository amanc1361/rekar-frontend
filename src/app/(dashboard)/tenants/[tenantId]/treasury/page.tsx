import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import Link from 'next/link';
import {
  ArrowDownUp, ArrowLeftRight, ChevronLeft, ClipboardCheck, FileCheck2, Landmark,
  Settings, Wallet,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui';
import {
  listCashBoxesAction, listBanksAction, listChequesAction,
  getTreasuryDashboardAction,
} from '@/features/treasury/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { TreasuryDashboard } from '@/features/treasury/components/TreasuryDashboard';
import { QuickTransactionButton } from '@/features/treasury/components/QuickTransactionButton';
import { formatNumber } from '@/lib/utils';
import { loadPermissions, hasPermission } from '@/features/rbac/server/guard';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'خزانه‌داری' };

export default async function TreasuryHubPage({ params }: Props) {
  const { tenantId } = await params;

  const [cashBoxesR, banksR, receivedChequesR, issuedChequesR] = await Promise.all([
    listCashBoxesAction(tenantId, true),
    listBanksAction(tenantId, true),
    listChequesAction(tenantId, { direction: 'received', status: 'in_hand', per_page: 1 }),
    listChequesAction(tenantId, { direction: 'issued', status: 'issued', per_page: 1 }),
  ]);

  // پیشخوان خزانه (نیازمند دوره مالی فعال)
  const fyR = await getActiveFiscalYearAction(tenantId);
  const dashboardR = fyR.status === 'success' && fyR.data
    ? await getTreasuryDashboardAction(tenantId, fyR.data.id)
    : null;
  const dashboard = dashboardR?.status === 'success' ? dashboardR.data : null;

  const cashBoxes = cashBoxesR.status === 'success' ? cashBoxesR.data : [];
  const banks = banksR.status === 'success' ? banksR.data : [];

  const totalCash = cashBoxes.reduce((sum, cb) => sum + Number(cb.balance ?? 0), 0);
  const totalBank = banks.reduce((sum, b) => sum + Number(b.balance ?? 0), 0);
  const pendingReceived = receivedChequesR.status === 'success' ? receivedChequesR.data.total : 0;
  const pendingIssued = issuedChequesR.status === 'success' ? issuedChequesR.data.total : 0;

  const permCtx = await loadPermissions(tenantId);
  const entRes = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(entRes.status === 'success' ? entRes.data : null);
  const cards = [
    { href: `/tenants/${tenantId}/treasury/cash-boxes`, perm: 'treasury:cash_box:read', feat: 'tre.cashbox', icon: Wallet, title: 'صندوق‌ها', description: 'مدیریت صندوق‌های نقدی' },
    { href: `/tenants/${tenantId}/treasury/bank-accounts`, perm: 'treasury:bank:read', feat: 'tre.bank', icon: Landmark, title: 'حساب‌های بانکی', description: 'مدیریت بانک‌ها و حساب‌های فعال' },
    { href: `/tenants/${tenantId}/treasury/cheques`, perm: 'treasury:cheque:read', feat: 'tre.cheques', icon: FileCheck2, title: 'چک‌ها', description: 'چک‌های دریافتی و پرداختی' },
    { href: `/tenants/${tenantId}/treasury/transactions`, perm: 'treasury:transaction:read', feat: 'tre.transactions', icon: ArrowDownUp, title: 'تراکنش‌ها', description: 'دریافت و پرداخت' },
    { href: `/tenants/${tenantId}/treasury/transfers`, perm: 'treasury:transfer:read', feat: 'tre.transfers', icon: ArrowLeftRight, title: 'انتقال داخلی', description: 'انتقال بین صندوق/بانک' },
    { href: `/tenants/${tenantId}/treasury/reconciliation`, perm: 'treasury:reconcile:read', feat: 'tre.reconcile', icon: ClipboardCheck, title: 'تطبیق بانکی', description: 'مطابقت صورت‌حساب' },
    { href: `/tenants/${tenantId}/treasury/settings`, perm: 'treasury:settings:read', feat: 'tre.settings', icon: Settings, title: 'تنظیمات', description: 'حساب‌های پیش‌فرض' },
  ].filter((c) => hasPermission(permCtx, c.perm) && gate.isFeatureEnabled(c.feat));

  return (
    <TenantModulePageContainer>
      <div className="mb-6 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">خزانه‌داری</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">مدیریت صندوق، بانک، چک و تراکنش‌های مالی</p>
        </div>
        {fyR.status === 'success' && fyR.data && hasPermission(permCtx, 'treasury:transaction:create') && (
          <QuickTransactionButton tenantId={tenantId} fiscalYearId={fyR.data.id} />
        )}
      </div>

      {dashboard && <TreasuryDashboard data={dashboard} />}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {!dashboard && (
          <>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
                  <Wallet size={12} />
                  <span>موجودی نقدی صندوق‌ها</span>
                </div>
                <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {formatNumber(totalCash)} <span className="text-xs text-[var(--text-tertiary)]">ریال</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
                  <Landmark size={12} />
                  <span>موجودی حساب‌های بانکی</span>
                </div>
                <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {formatNumber(totalBank)} <span className="text-xs text-[var(--text-tertiary)]">ریال</span>
                </p>
              </CardContent>
            </Card>
          </>
        )}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
              <FileCheck2 size={12} />
              <span>چک‌های دریافتی در دست</span>
            </div>
            <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">{pendingReceived}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-[var(--text-tertiary)] text-xs mb-1">
              <FileCheck2 size={12} />
              <span>چک‌های صادره در گردش</span>
            </div>
            <p className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">{pendingIssued}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.href} href={c.href}>
              <Card className="hover:border-[var(--border-secondary)] transition-colors cursor-pointer">
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                    <Icon size={20} />
                  </div>
                  <div className="flex-1">
                    <CardTitle>{c.title}</CardTitle>
                    <CardDescription className="mt-1">{c.description}</CardDescription>
                  </div>
                  <ChevronLeft size={16} className="text-[var(--text-tertiary)] shrink-0 mt-1" />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </TenantModulePageContainer>
  );
}
