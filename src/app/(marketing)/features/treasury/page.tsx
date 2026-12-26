import { MarketingDetailPage } from '@/components/marketing/MarketingDetailPage';
import { marketingMetadata, marketingPages } from '@/lib/marketing-pages';

export const metadata = marketingMetadata(marketingPages.treasury);
export default function Page() { return <MarketingDetailPage page={marketingPages.treasury} />; }
