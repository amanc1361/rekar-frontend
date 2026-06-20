'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  assignRolesToMemberApi,
} from '../api';
import type { MemberRoles } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function getMemberRolesAction(
  tenantId: string,
  memberId: string
): Promise<ActionResult<MemberRoles>> {
  try {
    const data = await apiAuthed<MemberRoles>(
      `/tenants/${tenantId}/members/${memberId}/roles`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function assignRolesToMemberAction(
  tenantId: string,
  memberId: string,
  roleIds: string[]
): Promise<ActionResult<MemberRoles>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await assignRolesToMemberApi(
      { accessToken, tenantId },
      memberId,
      roleIds
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
