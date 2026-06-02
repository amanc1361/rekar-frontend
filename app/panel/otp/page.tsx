"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthenticatedApi } from "@/app/hooks/useAuthenticatedApi";

type VerificationCodeView = {
  userId: number;
  fullName: string;
  phone: string;
  role: number;
  code: string;
};

const roleLabel = (role: number) => {
  switch (role) {
    case 1:
      return "سوپرادمین";
    case 2:
      return "ادمین";
    case 3:
      return "عمده‌فروش";
    case 4:
      return "خرده‌فروش";
    default:
      return "—";
  }
};

const REFRESH_MS = 5000;

export default function OtpCodesPage() {
  const { api } = useAuthenticatedApi();
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<VerificationCodeView[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // برای اینکه interval همیشه آخرین مقدار search را ببیند
  const searchRef = useRef(search);
  searchRef.current = search;

  const fetchCodes = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const res = await api.get<VerificationCodeView[]>({
          url: "/user/verification-codes",
          params: searchRef.current ? { search: searchRef.current } : undefined,
        });
        setItems(Array.isArray(res) ? res : []);
        setError(null);
        setLastUpdated(new Date());
      } catch (e: any) {
        setError(e?.message || "خطا در دریافت کدها");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [api]
  );

  // واکشی اولیه و هنگام تغییر متن جستجو (با کمی تأخیر)
  useEffect(() => {
    const id = setTimeout(() => fetchCodes(false), 300);
    return () => clearTimeout(id);
  }, [search, fetchCodes]);

  // رفرش خودکار
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => fetchCodes(true), REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, fetchCodes]);

  return (
    <div dir="rtl" className="VazirFont mx-auto max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100">
          کدهای تأیید کاربران
        </h1>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
          />
          به‌روزرسانی خودکار (هر ۵ ثانیه)
        </label>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو با شماره موبایل یا نام…"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
          dir="rtl"
        />
        <button
          onClick={() => fetchCodes(false)}
          className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          جستجو
        </button>
      </div>

      {error && (
        <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
        <table className="w-full text-right text-sm">
          <thead className="bg-gray-50 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            <tr>
              <th className="px-4 py-3 font-medium">نام</th>
              <th className="px-4 py-3 font-medium">شماره موبایل</th>
              <th className="px-4 py-3 font-medium">نوع کاربر</th>
              <th className="px-4 py-3 font-medium">کد تأیید</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {loading && items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  در حال بارگذاری…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  موردی یافت نشد
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr
                  key={it.userId}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                >
                  <td className="px-4 py-3 text-gray-800 dark:text-gray-100">
                    {it.fullName || "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-700 dark:text-gray-200" dir="ltr">
                    {it.phone}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                    {roleLabel(it.role)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="select-all rounded-md bg-blue-50 px-3 py-1 font-mono text-base font-bold tracking-widest text-blue-700"
                      dir="ltr"
                    >
                      {it.code}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {lastUpdated && (
        <div className="mt-2 text-left text-xs text-gray-400">
          آخرین به‌روزرسانی: {lastUpdated.toLocaleTimeString("fa-IR")}
        </div>
      )}
    </div>
  );
}
