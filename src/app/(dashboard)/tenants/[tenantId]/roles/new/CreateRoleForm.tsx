'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { createRoleAction, initialFormState } from '@/features/rbac/actions';

type Props = {
  tenantId: string;
};

export function CreateRoleForm({ tenantId }: Props) {
  const router = useRouter();
  const action = createRoleAction.bind(null, tenantId);
  const [state, formAction, pending] = useActionState(action, initialFormState);

  useEffect(() => {
    if (state.ok && state.data?.id) {
      // navigate به صفحه detail تا دسترسی‌ها تعریف شود
      router.push(`/tenants/${tenantId}/roles/${state.data.id}`);
    }
  }, [state.ok, state.data, router, tenantId]);

  return (
    <form action={formAction} className="space-y-5">
      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <FormField
        label="نام نقش"
        required
        htmlFor="role_name"
        error={state.fieldErrors?.name}
        hint="مثلاً: مسئول دفتر، کارمند خزانه‌داری"
      >
        <Input id="role_name" name="name" placeholder="نام نقش..." required />
      </FormField>

      <FormField
        label="توضیحات"
        htmlFor="role_description"
        error={state.fieldErrors?.description}
        hint="اختیاری"
      >
        <Input id="role_description" name="description" placeholder="توضیح کوتاه..." />
      </FormField>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.back()}
          disabled={pending}
        >
          انصراف
        </Button>
        <Button type="submit" variant="primary" loading={pending}>
          ساخت نقش
        </Button>
      </div>
    </form>
  );
}
