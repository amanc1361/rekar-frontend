'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  setMemberPermissionsApi,
  type PermissionMatrixRow,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

export async function getMemberPermissionsAction(
  tenantId: string,
  memberId: string
): Promise<ActionResult<Array<{ permission_code: string; granted: boolean }>>> {
  try {
    const data = await apiAuthed<Array<{ permission_code: string; granted: boolean }>>(
      `/tenants/${tenantId}/members/${memberId}/permissions`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function setMemberPermissionsAction(
  tenantId: string,
  memberId: string,
  grants: string[],
  denies: string[]
): Promise<ActionResult<{ ok: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await setMemberPermissionsApi({ accessToken, tenantId }, memberId, grants, denies);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getMemberEffectivePermissionsAction(
  tenantId: string,
  memberId: string
): Promise<ActionResult<{ permissions: string[] }>> {
  try {
    const data = await apiAuthed<{ permissions: string[] }>(
      `/tenants/${tenantId}/members/${memberId}/effective-permissions`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getMyPermissionsAction(
  tenantId: string
): Promise<ActionResult<{ permissions: string[] }>> {
  try {
    const data = await apiAuthed<{ permissions: string[] }>(
      `/tenants/${tenantId}/my-permissions`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getPermissionMatrixAction(
  tenantId: string
): Promise<ActionResult<PermissionMatrixRow[]>> {
  try {
    const data = await apiAuthed<PermissionMatrixRow[]>(
      `/tenants/${tenantId}/permission-matrix`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
