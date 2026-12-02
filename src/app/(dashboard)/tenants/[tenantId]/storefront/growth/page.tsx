import { TenantModulePageContainer } from "@/components/layout";
import { GrowthManager } from "@/features/shop/GrowthManager";
export const metadata = { title: "رشد و ارتباط با مشتریان فروشگاه" };
export default async function GrowthPage({ params }: { params: Promise<{ tenantId: string }> }) { const { tenantId } = await params; return <TenantModulePageContainer><GrowthManager tenantId={tenantId} /></TenantModulePageContainer>; }
