import { MarketingDetailPage } from '@/components/marketing/MarketingDetailPage';
import { marketingMetadata, marketingPages } from '@/lib/marketing-pages';

export const metadata = marketingMetadata(marketingPages.moadian);
export default function Page() { return <MarketingDetailPage page={marketingPages.moadian} />; }
