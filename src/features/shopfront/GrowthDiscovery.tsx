"use client";
import { useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdvancedFilters, AnalyticsConsent, ProductCommunity, GrowthStyles, type FilterOptions } from "./GrowthUI";
import { createGrowthAPI } from "./growth-client";
export function StoreFilters({ sub, base, filters, values }: { sub: string; base: string; filters: FilterOptions; values: Record<string, string> }) { const router = useRouter(); return <AdvancedFilters filters={filters} values={values} category={values.category_id || ""} onApply={query => router.push(`${base || "/"}${query ? `?${query}` : ""}#catalog`)} />; }
export function Community({ sub, base, productId, available }: { sub: string; base: string; productId: string; available: boolean }) { const api = useMemo(() => createGrowthAPI(sub), [sub]); return <ProductCommunity api={api} productId={productId} available={available} loginURL={`${base}/account`} />; }
export function StoreAnalytics({ sub }: { sub: string }) { const pathname = usePathname(); const api = useMemo(() => createGrowthAPI(sub), [sub]); const productId = pathname.includes("/products/") ? pathname.split("/products/")[1]?.split("/")[0] : undefined; return <><GrowthStyles /><AnalyticsConsent api={api} pathname={`${sub}:${pathname}`} productId={productId} /></>; }
