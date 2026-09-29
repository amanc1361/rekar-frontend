import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Alert } from '@/components/ui';
import { defaultChartAction, getDocumentTypeAction, listPostingFieldsAction } from '@/features/platform-admin/posting/actions';
import { DocumentTypeEditor } from '@/features/platform-admin/components/DocumentTypeEditor';

export const metadata = { title: 'ویرایش قالب سند' };

type Props = { params: Promise<{ id: string }> };

export default async function DocumentTypeEditorPage({ params }: Props) {
  const { id } = await params;
  const [detail, fields, chart] = await Promise.all([getDocumentTypeAction(id), listPostingFieldsAction(), defaultChartAction()]);
  const error = [detail, fields, chart].find((r) => r.status === 'error');
  return (
    <div className="space-y-4">
      <Link href="/platform-admin/accounting-posting" className="inline-flex items-center gap-1 text-sm text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
        <ChevronRight size={15} /> قالب‌های سند حسابداری
      </Link>
      {error && error.status === 'error' ? (
        <Alert variant="danger">{error.message}</Alert>
      ) : detail.status === 'success' && fields.status === 'success' && chart.status === 'success' ? (
        <DocumentTypeEditor detail={detail.data} fields={fields.data} chart={chart.data} />
      ) : null}
    </div>
  );
}
