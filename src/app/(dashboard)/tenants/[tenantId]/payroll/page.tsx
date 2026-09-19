import Link from 'next/link';
import { Users, Briefcase, Building2, Settings as SettingsIcon, FileText, ClipboardList, BadgeDollarSign, Calculator, Wallet, BarChart3 } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { ModuleLocked } from '@/components/layout/ModuleLocked';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'حقوق و دستمزد' };

export default async function PayrollHub({ params }: Props) {
  const { tenantId } = await params;
  const entRes = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(entRes.status === 'success' ? entRes.data : null);

  // ماژول خریداری نشده؟ به‌جای صفحه‌ی خالی، توضیح و راه خرید.
  if (gate.loaded && !gate.isModuleEnabled('PAY')) {
    return (
      <ModuleLocked
        tenantId={tenantId}
        moduleName="حقوق و دستمزد"
        highlights={['پرسنل و قراردادها', 'فیش حقوقی و محاسبه‌ی بیمه', 'گزارش‌های مالیاتی']}
      />
    );
  }
  const links = [
    {
      href: `/tenants/${tenantId}/payroll/employees`,
      icon: Users,
      title: 'پرسنل',
      description: 'مدیریت کارمندان، اطلاعات شخصی، بانکی و بیمه',
      feat: 'pay.employees',
    },
    {
      href: `/tenants/${tenantId}/payroll/departments`,
      icon: Building2,
      title: 'دپارتمان‌ها',
      description: 'تعریف بخش‌های سازمانی',
      feat: 'pay.organization',
    },
    {
      href: `/tenants/${tenantId}/payroll/positions`,
      icon: Briefcase,
      title: 'سمت‌ها',
      description: 'تعریف عناوین شغلی',
      feat: 'pay.organization',
    },
    {
      href: `/tenants/${tenantId}/payroll/contracts`,
      icon: FileText,
      title: 'احکام استخدام',
      description: 'صدور و مدیریت احکام پرسنل، حقوق پایه و مزایا',
      feat: 'pay.contracts',
    },
    {
      href: `/tenants/${tenantId}/payroll/calculator`,
      icon: Calculator,
      title: 'محاسبه‌گر فیش حقوقی',
      description: 'پیش‌نمایش محاسبه فیش بدون ذخیره — بررسی سناریوها',
      feat: 'pay.calculator',
    },
    {
      href: `/tenants/${tenantId}/payroll/periods`,
      icon: ClipboardList,
      title: 'دوره‌های حقوقی',
      description: 'محاسبه و دائم‌سازی حقوق ماهانه — دوره، فیش‌ها، تأیید',
      feat: 'pay.periods',
    },
    {
      href: `/tenants/${tenantId}/payroll/slips`,
      icon: BadgeDollarSign,
      title: 'فیش‌های حقوقی',
      description: 'مشاهده، ویرایش، چاپ و پرداخت فیش‌ها',
      feat: 'pay.slips',
    },
    {
      href: `/tenants/${tenantId}/payroll/loans`,
      icon: Wallet,
      title: 'وام‌ها',
      description: 'مدیریت وام پرسنل — اقساط خودکار از فیش کسر می‌شود',
      feat: 'pay.loans',
    },
    {
      href: `/tenants/${tenantId}/payroll/reports`,
      icon: BarChart3,
      title: 'گزارش‌های حقوق',
      description: 'خلاصه ماهانه/سالانه، خروجی بیمه DSK، مالیات و فایل بانکی',
      feat: 'pay.reports',
    },
    {
      href: `/tenants/${tenantId}/payroll/settings`,
      icon: SettingsIcon,
      title: 'تنظیمات حقوق و دستمزد',
      description: 'نرخ بیمه و مالیات، پلکان مالیاتی، حداقل حقوق سالانه',
      feat: 'pay.settings',
    },
  ].filter((l) => gate.isFeatureEnabled(l.feat));

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">حقوق و دستمزد</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        مدیریت پرسنل، احکام، فیش حقوقی، بیمه و مالیات
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Link key={l.href} href={l.href} className="block hover:opacity-90 transition-opacity">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{l.title}</h3>
                      <p className="text-sm text-[var(--text-tertiary)] mt-1">{l.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </TenantModulePageContainer>
  );
}
