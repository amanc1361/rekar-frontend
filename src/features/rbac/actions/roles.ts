'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createRoleApi, updateRoleApi, deleteRoleApi, assignPermissionsApi,
} from '../api';
import { createRoleSchema } from '../validation';
import type { Role, RoleDetail, Permission } from '@/types/api';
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

// ── Data fetching ────────────────────────────────────────────────

export async function listRolesAction(
  tenantId: string
): Promise<ActionResult<Role[]>> {
  try {
    const data = await apiAuthed<Role[]>(`/tenants/${tenantId}/roles`, {
      tenantId,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getRoleAction(
  tenantId: string,
  roleId: string
): Promise<ActionResult<RoleDetail>> {
  try {
    const data = await apiAuthed<RoleDetail>(
      `/tenants/${tenantId}/roles/${roleId}`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listPermissionsAction(
  moduleCode?: string
): Promise<ActionResult<Permission[]>> {
  try {
    const data = await apiAuthed<Permission[]>('/permissions', {
      query: moduleCode ? { module: moduleCode } : undefined,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Mutations ────────────────────────────────────────────────────

export async function createRoleAction(
  tenantId: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = createRoleSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description'),
  });
  if (!parsed.success) return zodErrorToFormState(parsed.error);

  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createRoleApi(
      { accessToken, tenantId },
      {
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || undefined,
      }
    );
    return {
      ok: true,
      message: 'نقش با موفقیت ساخته شد',
      data: { id: created.id, name: created.name },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function deleteRoleAction(
  tenantId: string,
  roleId: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteRoleApi({ accessToken, tenantId }, roleId);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function assignPermissionsAction(
  tenantId: string,
  roleId: string,
  permissionCodes: string[]
): Promise<ActionResult<RoleDetail>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await assignPermissionsApi(
      { accessToken, tenantId },
      roleId,
      permissionCodes
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateRoleAction(
  tenantId: string,
  roleId: string,
  input: { name: string; description?: string }
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await updateRoleApi({ accessToken, tenantId }, roleId, input);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** کپی نقش (سیستمی یا سفارشی) به نقش سفارشی تازه‌ی همین شرکت با همان مجوزها؛ محافظ اعطا در Backend اعمال می‌شود */
export async function cloneRoleAction(tenantId: string, roleId: string, name: string): Promise<ActionResult<{ id: string }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const src = await apiAuthed<RoleDetail>(`/tenants/${tenantId}/roles/${roleId}`, { tenantId });
    const created = await createRoleApi({ accessToken, tenantId }, { name: name.trim(), description: src.description || undefined });
    const codes = (src.permissions ?? []).map((p) => p.code);
    if (codes.length) await assignPermissionsApi({ accessToken, tenantId }, created.id, codes);
    return { status: 'success', data: { id: created.id } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
