import type { Metadata } from "next";
import { CustomerAccount } from "@/features/shopfront/CustomerAccount";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "حساب من", robots: PRIVATE_ROBOTS };

export default async function CustomerAccountPage({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <section className="mx-auto max-w-4xl space-y-5"><header><h1 className="text-2xl font-black sm:text-3xl">حساب من</h1><p className="mt-2 text-sm opacity-65">با تأیید شماره موبایل، سفارش‌ها و درخواست‌های مرجوعی خود را مشاهده کنید.</p></header><CustomerAccount subdomain={subdomain} /></section>;
}
