"use server";

import { getAccessToken } from "@/lib/auth/cookies";
import { redirect } from "next/navigation";
import { apiFetch, getErrorMessage } from "@/lib/api";

type R = { status: "success" } | { status: "error"; message: string };
export type CompanyAccessItem = {
  tenant_id: string;
  name: string;
  selected: boolean;
  is_owner: boolean;
};
type DataR<T> =
  { status: "success"; data: T } | { status: "error"; message: string };

async function call(fn: (accessToken: string) => Promise<unknown>): Promise<R> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: "error", message: "لطفاً مجدداً وارد شوید" };
  try {
    await fn(accessToken);
    return { status: "success" };
  } catch (e) {
    return { status: "error", message: getErrorMessage(e) };
  }
}

/** حذف واقعی عضو بی‌فعالیت (عضو دارای سابقه حذف نمی‌شود؛ پیام پیشنهاد غیرفعال‌سازی) */
export async function deleteMemberAction(
  tenantId: string,
  memberId: string,
): Promise<R> {
  const r = await call((accessToken) =>
    apiFetch(`/tenants/${tenantId}/members/${memberId}`, {
      method: "DELETE",
      accessToken,
      tenantId,
    }),
  );
  // هدایت از خود اکشن: صفحه‌ی عضوِ حذف‌شده دوباره ساخته نمی‌شود (ناوبری سمت کلاینت پس از اکشن بی‌اثر می‌ماند)
  if (r.status === "success") redirect(`/tenants/${tenantId}/members`);
  return r;
}

/** غیرفعال‌سازی (قطع دسترسی، حفظ تاریخچه) یا فعال‌سازی دوباره */
export async function setMemberStatusAction(
  tenantId: string,
  memberId: string,
  active: boolean,
): Promise<R> {
  return call((accessToken) =>
    apiFetch(`/tenants/${tenantId}/members/${memberId}/status`, {
      method: "PUT",
      accessToken,
      tenantId,
      body: { active },
    }),
  );
}

export async function getMemberCompanyAccessAction(
  tenantId: string,
  memberId: string,
): Promise<DataR<CompanyAccessItem[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: "error", message: "لطفاً مجدداً وارد شوید" };
  try {
    return {
      status: "success",
      data: await apiFetch<CompanyAccessItem[]>(
        `/tenants/${tenantId}/members/${memberId}/company-access`,
        { accessToken, tenantId },
      ),
    };
  } catch (e) {
    return { status: "error", message: getErrorMessage(e) };
  }
}

export async function updateMemberCompanyAccessAction(
  tenantId: string,
  memberId: string,
  tenantIds: string[],
): Promise<DataR<CompanyAccessItem[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: "error", message: "لطفاً مجدداً وارد شوید" };
  try {
    return {
      status: "success",
      data: await apiFetch<CompanyAccessItem[]>(
        `/tenants/${tenantId}/members/${memberId}/company-access`,
        {
          method: "PUT",
          accessToken,
          tenantId,
          body: { tenant_ids: tenantIds },
        },
      ),
    };
  } catch (e) {
    return { status: "error", message: getErrorMessage(e) };
  }
}
