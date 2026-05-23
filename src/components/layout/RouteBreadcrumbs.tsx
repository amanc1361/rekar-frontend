"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type RouteBreadcrumbsProps = {
  tenantId: string;
  labels?: Record<string, string>;
};

type Crumb = {
  href: string;
  label: string;
};

const rootLabels: Record<string, string> = {
  accounting: "حسابداری",
  inventory: "انبار",
  sales: "فروش",
  members: "اعضا",
  roles: "نقش‌ها",
  settings: "تنظیمات",
};

const labelsBySection: Record<string, Record<string, string>> = {
  accounting: {
    coa: "سرفصل های حسابداری",
    "fiscal-years": "سال‌های مالی",
    "floating-subs": "تفصیلی شناور",
    journal: "اسناد حسابداری",
    recurring: "اسناد دوره‌ای",
    reports: "گزارش‌های مالی",
    templates: "قالب‌های سند",
  },
  inventory: {
    categories: "دسته‌بندی کالاها",
    documents: "اسناد انبار",
    products: "کالاها",
    reports: "گزارش‌های انبار",
    settings: "تنظیمات انبار",
    stock: "موجودی فعلی",
    warehouses: "انبارها",
  },
  sales: {
    customers: "مشتریان",
    documents: "اسناد فروش",
    payments: "دریافت‌ها",
    reports: "گزارش‌های فروش",
    settings: "تنظیمات فروش",
  },
};

const reportLabels: Record<string, string> = {
  aging: "تحلیل سنی دریافتنی‌ها",
  "by-period": "فروش ماهیانه",
  "top-customers": "مشتریان برتر",
  "top-products": "کالاهای پرفروش",
  "account-browse": "مرور حساب‌ها",
  "balance-sheet": "ترازنامه",
  "general-ledger": "دفتر کل",
  "journal-ledger": "دفتر روزنامه",
  "profit-loss": "صورت سود و زیان",
  "subsidiary-ledger": "دفتر معین",
  "trial-balance": "تراز آزمایشی",
  kardex: "کاردکس کالا",
  "low-stock": "هشدار کمبود موجودی",
  valuation: "ارزش موجودی",
};

const segmentLabels: Record<string, string> = {
  statement: "صورتحساب",
};

function isLikelyDynamicSegment(segment: string) {
  return /^\d+$/.test(segment) || /^[0-9a-f-]{12,}$/i.test(segment);
}

function getNewLabel(previous: string) {
  switch (previous) {
    case "coa":
      return "افزودن سرفصل";
    case "templates":
      return "قالب سند جدید";
    case "journal":
      return "سند جدید";
    case "documents":
      return "سند جدید";
    case "products":
      return "کالای جدید";
    case "payments":
      return "ثبت دریافت";
    case "customers":
      return "مشتری جدید";
    case "roles":
      return "نقش جدید";
    default:
      return "افزودن";
  }
}

function getEditLabel(previous: string, beforePrevious: string) {
  if (beforePrevious === "coa") return "ویرایش سرفصل";
  if (beforePrevious === "journal") return "ویرایش سند حسابداری";
  if (beforePrevious === "documents") return "ویرایش سند";
  if (beforePrevious === "products") return "ویرایش کالا";
  if (previous) return "ویرایش";

  return "ویرایش";
}

function getDetailLabel(previous: string) {
  switch (previous) {
    case "coa":
      return "جزئیات سرفصل";
    case "journal":
      return "جزئیات سند حسابداری";
    case "documents":
      return "جزئیات سند";
    case "products":
      return "جزئیات کالا";
    case "payments":
      return "جزئیات دریافت";
    case "customers":
      return "جزئیات مشتری";
    case "roles":
      return "جزئیات نقش";
    default:
      return "جزئیات";
  }
}

function getContextLabel(segments: string[], index: number) {
  const section = segments[0];
  const segment = segments[index];
  const previous = segments[index - 1];
  const beforePrevious = segments[index - 2];

  if (index === 0) return rootLabels[segment] ?? segment;
  if (segment === "reports")
    return labelsBySection[section]?.reports ?? "گزارش‌ها";
  if (previous === "reports") return reportLabels[segment] ?? segment;
  if (segment === "new") return getNewLabel(previous);
  if (segment === "edit") return getEditLabel(previous, beforePrevious);
  if (isLikelyDynamicSegment(segment)) return getDetailLabel(previous);

  return (
    labelsBySection[section]?.[segment] ??
    rootLabels[segment] ??
    segmentLabels[segment] ??
    segment
  );
}

function buildCrumbs(
  pathname: string,
  tenantId: string,
  labels: Record<string, string>,
) {
  const tenantRoot = `/tenants/${tenantId}`;
  const routePart = pathname.split(tenantRoot)[1] ?? "";
  const segments = routePart.split("/").filter(Boolean);
  const crumbs: Crumb[] = [
    { href: tenantRoot, label: labels[tenantRoot] ?? "خانه" },
  ];

  let href = tenantRoot;
  segments.forEach((segment, index) => {
    href += `/${segment}`;
    crumbs.push({
      href,
      label:
        labels[href] ?? labels[segment] ?? getContextLabel(segments, index),
    });
  });

  return crumbs;
}

export function RouteBreadcrumbs({
  tenantId,
  labels = {},
}: RouteBreadcrumbsProps) {
  const pathname = usePathname();
  const crumbs = buildCrumbs(pathname, tenantId, labels);

  if (crumbs.length <= 1) return null;

  return (
    <nav aria-label="مسیر صفحه" className="route-breadcrumbs">
      <ol>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;

          return (
            <li key={crumb.href}>
              {index > 0 && (
                <span className="route-breadcrumb-separator">/</span>
              )}
              {isLast ? (
                <span aria-current="page" className="route-breadcrumb-current">
                  {crumb.label}
                </span>
              ) : (
                <Link href={crumb.href} className="route-breadcrumb-link">
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
