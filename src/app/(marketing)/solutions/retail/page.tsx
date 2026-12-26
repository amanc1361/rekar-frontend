import { MarketingDetailPage } from '@/components/marketing/MarketingDetailPage';
import { marketingMetadata, marketingPages } from '@/lib/marketing-pages';

export const metadata = marketingMetadata(marketingPages.retail);
export default function Page() { return <MarketingDetailPage page={marketingPages.retail} />; }
