'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createFloatingSubApi, updateFloatingSubApi, deleteFloatingSubApi,
} from '../api';
import { createFloatingSubSchema } from '../validation';
import type { FloatingSub, DimensionType } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function zodErrorToFormState(error: import('zod').ZodError): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return { ok: false, message: 'لطفاً موارد قرمز را اصلاح کنید', fieldErrors };
}

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

export async function listDimensionTypesAction(
  tenantId: string
): Promise<ActionResult<DimensionType[]>> {
  try {
    const data = await apiAuthed<DimensionType[]>(
      '/accounting/dimension-types',
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listFloatingSubsAction(
  tenantId: string,
  options: { dimension_type_id?: string; q?: string } = {}
): Promise<ActionResult<FloatingSub[]>> {
  try {
    const data = await apiAuthed<FloatingSub[]>('/accounting/floating-subs', {
      tenantId,
      query: {
        dimension_type_id: options.dimension_type_id,
        q: options.q,
        per_page: 100,
      },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createFloatingSubAction(
  tenantId: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = createFloatingSubSchema.safeParse({
    dimension_type_id: formData.get('dimension_type_id'),
    code: formData.get('code') || undefined,
    name: formData.get('name'),
    description: formData.get('description') || undefined,
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createFloatingSubApi(
      { accessToken, tenantId },
      {
        dimension_type_id: parsed.data.dimension_type_id,
        code: parsed.data.code,
        name: parsed.data.name,
        description: parsed.data.description,
      }
    );
    return {
      ok: true,
      message: 'تفصیلی با موفقیت ساخته شد',
      data: { id: created.id, code: created.code },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function deleteFloatingSubAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteFloatingSubApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

