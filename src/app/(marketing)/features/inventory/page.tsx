import { MarketingDetailPage } from '@/components/marketing/MarketingDetailPage';
import { marketingMetadata, marketingPages } from '@/lib/marketing-pages';

export const metadata = marketingMetadata(marketingPages.inventory);
export default function Page() { return <MarketingDetailPage page={marketingPages.inventory} />; }
