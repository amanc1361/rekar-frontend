"use client";
import { useMemo } from "react";
import { GrowthAdmin, type GrowthAPI } from "@/features/shopfront/GrowthUI";
import { growthAdminAction } from "./growth-actions";
export function GrowthManager({ tenantId }: { tenantId: string }) {
  const api = useMemo<GrowthAPI>(() => async <T,>(resource: string, options = {}) => { const result = await growthAdminAction(tenantId, resource, options); if (result.status === "error") throw new Error(result.message); return result.data as T; }, [tenantId]);
  return <GrowthAdmin api={api} />;
}
