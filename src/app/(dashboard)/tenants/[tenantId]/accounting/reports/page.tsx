import { RouteBreadcrumbs } from "@/components/layout";
import Link from "next/link";
import {
  ScaleIcon,
  FileText,
  BookOpen,
  Building,
  TrendingUp,
  Layers,
  ChevronLeft,
  Waves,
  BarChart3,
  Target,
} from "lucide-react";
import { AccountingPageContainer } from "@/features/accounting/components/AccountingPageContainer";
import { Card, CardContent, CardTitle, CardDescription } from "@/components/ui";
type Props = {
  params: Promise<{
    tenantId: string;
  }>;
};
export const metadata = { title: "گزارش‌ها" };
export default async function ReportsHubPage({ params }: Props) {
  const { tenantId } = await params;
  const reports = [
    {
      href: `/tenants/${tenantId}/accounting/reports/account-browse`,
      icon: Layers,
      title: "مرور حساب‌ها",
      description: "درخت سرفصل‌ها با مانده هر سطح",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/trial-balance`,
      icon: ScaleIcon,
      title: "تراز آزمایشی",
      description: "لیست سرفصل‌ها با جمع بدهکار/بستانکار",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/general-ledger`,
      icon: BookOpen,
      title: "دفتر کل",
      description: "گردش یک سرفصل با مانده تجمعی",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/subsidiary-ledger`,
      icon: FileText,
      title: "دفتر معین",
      description: "گردش یک سرفصل گروه‌بندی شده با تفصیلی",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/journal-ledger`,
      icon: FileText,
      title: "دفتر روزنامه",
      description: "لیست همه‌ی اسناد به ترتیب تاریخ",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/floating-sub-ledger`,
      icon: BookOpen,
      title: "کارت حساب تفصیل",
      description: "ریز گردش یک تفصیل شناور (طرف‌حساب) با مانده در گردش",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/balance-sheet`,
      icon: Building,
      title: "ترازنامه",
      description: "دارایی‌ها، بدهی‌ها، حقوق صاحبان",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/profit-loss`,
      icon: TrendingUp,
      title: "صورت سود و زیان",
      description: "درآمدها، هزینه‌ها، سود/زیان دوره",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/cash-flow`,
      icon: Waves,
      title: "صورت جریان وجوه نقد",
      description: "جریان نقد عملیاتی، سرمایه‌گذاری و تأمین مالی (روش مستقیم/غیرمستقیم)",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/dimensional-pnl`,
      icon: BarChart3,
      title: "سود و زیان به‌تفکیک",
      description: "گزارش سودآوری به‌تفکیک پروژه‌ها یا مراکز هزینه",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/variance`,
      icon: Target,
      title: "انحراف بودجه",
      description: "مقایسه بودجه پیش‌بینی‌شده با عملکرد واقعی",
    },
    {
      href: `/tenants/${tenantId}/accounting/reports/financial-statements`,
      icon: FileText,
      title: "صورت‌های مالی (دارایی)",
      description: "ترازنامه + سود و زیان یکپارچه، قابل چاپ و ارائه به سازمان امور مالیاتی",
    },
  ];
  return (
    <AccountingPageContainer>
      {" "}
      <RouteBreadcrumbs tenantId={tenantId} />{" "}
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        {" "}
        گزارش‌های مالی{" "}
      </h1>{" "}
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        {" "}
        تراز، دفاتر، ترازنامه و سود و زیان — همه با خروجی اکسل{" "}
      </p>{" "}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {" "}
        {reports.map((r) => (
          <Link key={r.href} href={r.href}>
            {" "}
            <Card className="hover:border-[var(--border-secondary)] transition-colors">
              {" "}
              <CardContent className="flex items-start gap-4 p-5">
                {" "}
                <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center shrink-0">
                  {" "}
                  <r.icon
                    size={18}
                    className="text-[var(--text-primary)]"
                  />{" "}
                </div>{" "}
                <div className="flex-1 min-w-0">
                  {" "}
                  <CardTitle>{r.title}</CardTitle>{" "}
                  <CardDescription className="mt-1">
                    {r.description}
                  </CardDescription>{" "}
                </div>{" "}
                <ChevronLeft
                  size={16}
                  className="text-[var(--text-tertiary)] shrink-0 mt-1"
                />{" "}
              </CardContent>{" "}
            </Card>{" "}
          </Link>
        ))}{" "}
      </div>{" "}
    </AccountingPageContainer>
  );
}
