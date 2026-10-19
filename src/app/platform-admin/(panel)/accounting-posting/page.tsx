import { Alert } from '@/components/ui';
import { listDocumentTypesAction, listPostingFieldsAction } from '@/features/platform-admin/posting/actions';
import { PostingTemplatesWorkspace } from '@/features/platform-admin/components/PostingTemplatesWorkspace';
import { ExportPostingConfigButton } from '@/features/platform-admin/components/ExportPostingConfigButton';

export const metadata = { title: 'قالب‌های سند حسابداری' };

export default async function AccountingPostingPage() {
  const [types, fields] = await Promise.all([listDocumentTypesAction(), listPostingFieldsAction()]);
  const error = types.status === 'error' ? types.message : fields.status === 'error' ? fields.message : null;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">قالب‌های سند حسابداری</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">
          تعریف سراسری اینکه هر عملیات ماژول‌ها (فروش، خرید، خزانه و…) چه سند حسابداری‌ای بزند — یک‌بار برای همه‌ی شرکت‌ها
        </p>
        </div>
        <ExportPostingConfigButton />
      </div>
      {error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <PostingTemplatesWorkspace
          documentTypes={types.status === 'success' ? types.data : []}
          fields={fields.status === 'success' ? fields.data : []}
        />
      )}
    </div>
  );
}
