'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Play, FileText, Sparkles, Pencil } from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, CardTitle,
} from '@/components/ui';
import { deleteTemplateAction } from '@/features/accounting/actions';
import { ExpandTemplateDialog } from '@/features/accounting/components/ExpandTemplateDialog';
import { toFa } from '@/lib/utils';
import type { EntryTemplate, FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  initialTemplates: EntryTemplate[];
  fiscalYears: FiscalYearAccounting[];
};

export function TemplatesListClient({ tenantId, initialTemplates, fiscalYears }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [activeTemplate, setActiveTemplate] = useState<EntryTemplate | null>(null);

  const handleDelete = async (id: string) => {
    if (!await confirmAction('قالب حذف شود؟')) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteTemplateAction(tenantId, id);
      if (result.status === 'success') {
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در حذف');
      }
    });
  };

  if (initialTemplates.length === 0) {
    return (
      <div className="text-center py-16 px-6 rounded-lg border border-dashed border-[var(--border-primary)]">
        <Sparkles size={32} className="mx-auto text-[var(--text-tertiary)]" />
        <h3 className="mt-4 text-base font-medium text-[var(--text-primary)]">
          هنوز قالبی تعریف نشده
        </h3>
        <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-md mx-auto">
          قالب‌ها به شما کمک می‌کنند اسناد تکراری مثل پرداخت اجاره، حقوق و استهلاک را
          با چند کلیک ثبت کنید.
        </p>
        <Button
          variant="primary"
          className="mt-6"
          onClick={() => router.push(`/tenants/${tenantId}/accounting/templates/new`)}
        >
          ساخت اولین قالب
        </Button>
      </div>
    );
  }

  return (
    <>
      {error && <Alert variant="danger" className="mb-4">{error}</Alert>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {initialTemplates.map((t) => (
          <Card key={t.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <FileText size={16} className="text-[var(--text-tertiary)] shrink-0" />
                    <CardTitle className="truncate">{t.name}</CardTitle>
                    {!t.is_active && <Badge variant="default">غیرفعال</Badge>}
                  </div>
                  {t.description && (
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
                <span>{toFa(t.template_data.length)} ردیف</span>
                {t.variables.length > 0 && (
                  <span>{toFa(t.variables.length)} متغیر</span>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-primary)]">
                <Button
                  size="sm"
                  variant="primary"
                  iconStart={<Play size={12} />}
                  onClick={() => setActiveTemplate(t)}
                  disabled={!t.is_active || fiscalYears.length === 0}
                >
                  استفاده
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  iconStart={<Pencil size={12} />}
                  onClick={() => router.push(`/tenants/${tenantId}/accounting/templates/${t.id}/edit`)}
                >
                  ویرایش
                </Button>
                <span className="flex-1" />
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  disabled={pending}
                  className="w-8 h-8 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                  aria-label="حذف"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {activeTemplate && (
        <ExpandTemplateDialog
          tenantId={tenantId}
          template={activeTemplate}
          fiscalYears={fiscalYears}
          onClose={() => setActiveTemplate(null)}
        />
      )}
    </>
  );
}
