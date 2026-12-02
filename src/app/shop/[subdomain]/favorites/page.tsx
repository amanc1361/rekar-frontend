import { FavoritesPage } from "@/features/shopfront/FavoritesPage";
import { shopBase } from "@/features/shopfront/base";
export const metadata = { title: "علاقه‌مندی‌ها", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) { const { subdomain } = await params; return <FavoritesPage sub={subdomain} base={await shopBase(subdomain)} />; }
