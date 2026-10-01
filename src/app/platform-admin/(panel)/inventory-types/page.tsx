import { Alert } from '@/components/ui';
import { listDocumentTypesAction } from '@/features/platform-admin/posting/actions';
import { listInventoryTypesAction } from '@/features/platform-admin/inventory-types/actions';
import { InventoryTypesWorkspace } from '@/features/platform-admin/inventory-types/InventoryTypesWorkspace';

export const metadata = { title: 'انواع عملیات انبار' };

export default async function InventoryTypesPage() {
  const [types, docs] = await Promise.all([listInventoryTypesAction(), listDocumentTypesAction()]);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">انواع عملیات انبار</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">هر نوع رسید یا حواله به یک نوع سند حسابداری وصل است؛ نگاشت تعیین می‌کند هر فیلد قرارداد از کجای سند انبار پر شود.</p>
      </div>
      {types.status === 'error' ? <Alert variant="danger">{types.message}</Alert> : (
        <InventoryTypesWorkspace types={types.data} docTypes={docs.status === 'success' ? docs.data : []} />
      )}
    </div>
  );
}
