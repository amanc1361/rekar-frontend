import Link from 'next/link';
import { Users, ListChecks, Award, MapPin, Heart } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function AgentsHubPage({ params }: Props) {
  const { tenantId } = await params;
  const base = `/tenants/${tenantId}/sales`;

  const items = [
    {
      href: `${base}/agents/list`,
      icon: Users,
      title: 'فروشندگان، ویزیتورها و بازاریاب‌ها',
      desc: 'مدیریت لیست ویزیتورها و تنظیمات کمیسیون پیش‌فرض',
      color: 'text-[var(--primary)]',
    },
    {
      href: `${base}/commissions`,
      icon: Award,
      title: 'کمیسیون‌ها',
      desc: 'پیگیری، تأیید و پرداخت کمیسیون‌ها',
      color: 'text-[var(--success)]',
    },
    {
      href: `${base}/visits`,
      icon: MapPin,
      title: 'گزارش ویزیت',
      desc: 'ثبت ویزیت‌های ویزیتورها و آمار عملکرد',
      color: 'text-[var(--info)]',
    },
    {
      href: `${base}/attributions`,
      icon: Heart,
      title: 'ارجاع‌های بازاریاب',
      desc: 'مدیریت معرفی مشتری توسط بازاریاب‌ها',
      color: 'text-[var(--warning)]',
    },
  ];

  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
          مدیریت فروش و کمیسیون
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          سیستم یکپارچه فروشنده، ویزیتور، بازاریاب با موتور کمیسیون قابل تنظیم
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              className="block group transition-transform hover:-translate-y-0.5"
            >
              <Card className="h-full hover:border-[var(--primary)] transition-colors">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-md bg-[var(--bg-secondary)] ${it.color}`}>
                      <Icon size={20} />
                    </div>
                    <div className="flex-1">
                      <h2 className="font-semibold mb-1">{it.title}</h2>
                      <p className="text-xs text-[var(--text-tertiary)]">{it.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 p-4 rounded-md bg-[var(--bg-secondary)]/40 border border-[var(--border-primary)] text-xs text-[var(--text-secondary)] space-y-1">
        <p className="font-semibold flex items-center gap-2">
          <ListChecks size={12} />
          نکات
        </p>
        <p>• <strong>فروشنده (sales_rep)</strong>: می‌تواند مستقیم فاکتور صادر کند و کمیسیون می‌گیرد.</p>
        <p>• <strong>ویزیتور (visitor)</strong>: می‌تواند سفارش بگیرد؛ فلگ "اجازه صدور فاکتور" قابل تنظیم است.</p>
        <p>• <strong>بازاریاب (marketer)</strong>: فقط مشتری معرفی می‌کند؛ کمیسیون lifetime در دوره اعتبار.</p>
        <p>• قواعد کمیسیون با دامنه <em>محصول/دسته/مشتری</em> می‌توانند ویزیتور پیش‌فرض را جایگزین کنند.</p>
      </div>
    </TenantModulePageContainer>
  );
}
