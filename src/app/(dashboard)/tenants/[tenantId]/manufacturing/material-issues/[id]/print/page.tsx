import { notFound } from 'next/navigation';
import { getIssueAction } from '@/features/manufacturing/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert } from '@/components/ui';
import { MaterialIssuePrintView } from './MaterialIssuePrintView';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export const metadata = { title: 'چاپ حواله مواد' };

export default async function MaterialIssuePrintPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [iss, tenantR] = await Promise.all([
    getIssueAction(tenantId, id),
    getTenantAction(tenantId),
  ]);

  if (iss.status === 'error') {
    if (iss.message?.includes('not found')) notFound();
    return <Alert variant="danger">{iss.message}</Alert>;
  }
  const tenant = tenantR.status === 'success' ? tenantR.data.tenant : null;

  return <MaterialIssuePrintView issue={iss.data} tenant={tenant} />;
}
