"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save } from "lucide-react";
import { Alert, Button, Card, CardContent } from "@/components/ui";
import {
  updateMemberCompanyAccessAction,
  type CompanyAccessItem,
} from "@/features/rbac/actions/memberAdmin";

export function CompanyAccessPanel({
  tenantId,
  memberId,
  initial,
}: {
  tenantId: string;
  memberId: string;
  initial: CompanyAccessItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState(
    () => new Set(initial.filter((x) => x.selected).map((x) => x.tenant_id)),
  );
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pending, start] = useTransition();
  const changed = useMemo(
    () => items.some((x) => x.selected !== selected.has(x.tenant_id)),
    [items, selected],
  );
  const toggle = (item: CompanyAccessItem) => {
    if (item.is_owner) return;
    setMessage(null);
    setSelected((old) => {
      const next = new Set(old);
      next.has(item.tenant_id)
        ? next.delete(item.tenant_id)
        : next.add(item.tenant_id);
      return next;
    });
  };
  const save = () =>
    start(async () => {
      setMessage(null);
      const result = await updateMemberCompanyAccessAction(tenantId, memberId, [
        ...selected,
      ]);
      if (result.status === "error")
        return setMessage({ ok: false, text: result.message });
      setItems(result.data);
      router.refresh();
      setSelected(
        new Set(result.data.filter((x) => x.selected).map((x) => x.tenant_id)),
      );
      setMessage({
        ok: true,
        text: "دسترسی کاربر به شرکت‌های انتخاب‌شده ذخیره شد.",
      });
    });
  return (
    <section id="company-access" className="mb-6 scroll-mt-24">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-start gap-3">
            <Building2
              className="mt-0.5 text-[var(--color-brand-600)]"
              size={20}
            />
            <div>
              <h2 className="font-semibold">دسترسی به شرکت‌ها</h2>
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                کاربر می‌تواند وارد شرکت‌های انتخاب‌شده شود. با برداشتن تیک و ذخیره، دسترسی او به آن شرکت قطع می‌شود و سوابقش حفظ می‌شود.
              </p>
            </div>
          </div>
          {message && (
            <Alert variant={message.ok ? "success" : "danger"}>
              {message.text}
            </Alert>
          )}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <label
                key={item.tenant_id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--border-primary)] p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selected.has(item.tenant_id)}
                  disabled={item.is_owner || pending}
                  onChange={() => toggle(item)}
                />
                <span className="flex-1">{item.name}</span>
                {item.tenant_id === tenantId && <span className="text-xs text-[var(--text-tertiary)]">شرکت جاری</span>}
                {item.is_owner && (
                  <span className="text-xs text-[var(--text-tertiary)]">
                    مالک
                  </span>
                )}
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              iconStart={<Save size={14} />}
              disabled={!changed}
              loading={pending}
              onClick={save}
            >
              ذخیره دسترسی شرکت‌ها
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
