'use client';

import { useActionState } from 'react';
import { Building2, Hash } from 'lucide-react';
import { Button, FormField, Input, Alert } from '@/components/ui';
import { createTenantAction, initialFormState } from '../actions';

export function CreateTenantForm() {
  const [state, action, pending] = useActionState(createTenantAction, initialFormState);

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormField
        label="نام شرکت"
        required
        htmlFor="name"
        error={state.fieldErrors?.name}
      >
        <Input
          id="name"
          name="name"
          autoFocus
          iconStart={<Building2 size={16} />}
          placeholder="مثلاً: تجارت پویا"
          error={!!state.fieldErrors?.name}
          required
        />
      </FormField>

      <FormField
        label="نام رسمی (اختیاری)"
        htmlFor="legal_name"
        error={state.fieldErrors?.legal_name}
        hint="نام ثبت‌شده در اسناد رسمی"
      >
        <Input
          id="legal_name"
          name="legal_name"
          placeholder="شرکت تجارت پویا (سهامی خاص)"
          error={!!state.fieldErrors?.legal_name}
        />
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="شناسه ملی (اختیاری)"
          htmlFor="national_id"
          error={state.fieldErrors?.national_id}
        >
          <Input
            id="national_id"
            name="national_id"
            iconStart={<Hash size={16} />}
            inputMode="numeric"
            dir="ltr"
            error={!!state.fieldErrors?.national_id}
          />
        </FormField>

        <FormField
          label="شناسه مالیاتی (اختیاری)"
          htmlFor="tax_id"
          error={state.fieldErrors?.tax_id}
        >
          <Input
            id="tax_id"
            name="tax_id"
            iconStart={<Hash size={16} />}
            inputMode="numeric"
            dir="ltr"
            error={!!state.fieldErrors?.tax_id}
          />
        </FormField>
      </div>

      {state.message && !state.ok && (
        <Alert variant="danger">{state.message}</Alert>
      )}

      <div className="pt-2">
        <Button type="submit" variant="primary" size="lg" loading={pending} fullWidth>
          {pending ? 'در حال ساخت...' : 'ساخت شرکت'}
        </Button>
      </div>
    </form>
  );
}
