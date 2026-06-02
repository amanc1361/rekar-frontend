"use client";

import { useState, useEffect } from "react";
import { useAuthenticatedApi } from "@/app/hooks/useAuthenticatedApi";
import { toast } from "react-toastify";
import ToggleSwitch from "@/app/components/shared/ToggleSwitch"; // استفاده از کامپوننت موجود
import LoadingSpinner from "@/app/components/Loading/Loading";

export default function AdminDollarControl() {
  const { api } = useAuthenticatedApi();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // States
  const [isManual, setIsManual] = useState(false);
  const [price, setPrice] = useState("");

  // دریافت وضعیت فعلی از سرور
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        // آدرسی که در بک‌اند ساختید
        const res: any = await api.get({ url: "/user/admin/dollar-settings" }); 
        setIsManual(res.isManual);
        setPrice(res.price ? String(res.price) : "");
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, [api]);

  const handleSubmit = async () => {
    if (isManual && !price) {
      toast.error("لطفاً قیمت دلار را وارد کنید");
      return;
    }

    setSaving(true);
    try {
      await api.post({
        url: "/user/admin/dollar-settings",
        body: {
          isManual,
          price: price, // ارسال به صورت string
        },
      });
      
      toast.success(isManual 
        ? "حالت دستی فعال شد و قیمت محصولات به‌روزرسانی شد." 
        : "حالت اتوماتیک فعال شد. قیمت‌ها با آپدیت بعدی API تغییر می‌کنند."
      );
    } catch (e: any) {
      toast.error(e?.message || "خطا در ذخیره تنظیمات");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-4"><LoadingSpinner mode="inline" size="small"/></div>;

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <span>💵</span> مدیریت نرخ ارز سیستم
        </h2>
        
        {/* نشانگر وضعیت */}
        <span className={`text-xs px-3 py-1 rounded-full ${isManual ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
          {isManual ? "حالت دستی" : "حالت اتوماتیک (API)"}
        </span>
      </div>

      <div className="space-y-6">
        {/* سوییچ تغییر حالت */}
        <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl">
          <span className="text-sm text-gray-700 dark:text-gray-300">
            کنترل قیمت دلار به صورت دستی
          </span>
          <ToggleSwitch 
            id="dollar-mode-switch"
            label=""
            checked={isManual}
            onChange={(e) => setIsManual(e.target.checked)}
          />
        </div>

        {/* اینپوت قیمت (فقط در حالت دستی فعال است) */}
        <div className={`transition-all duration-300 ${isManual ? "opacity-100 h-auto" : "opacity-50 grayscale"}`}>
          <label className="block text-sm mb-2 text-gray-600 dark:text-gray-400">
            قیمت دلار (تومان)
          </label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            disabled={!isManual} // اگر اتوماتیک بود، غیرفعال شود
            placeholder="مثلا: 50000"
            className="w-full rounded-xl border border-gray-300 p-3 text-lg font-mono outline-none focus:border-blue-600 dark:bg-gray-700 dark:border-gray-600"
          />
          {isManual && (
            <p className="text-xs text-amber-600 mt-2">
              * با ذخیره، قیمت محصولات تمام کاربرانی که «آپدیت خودکار» دارند، بلافاصله با این نرخ محاسبه می‌شود.
            </p>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-70 flex justify-center items-center gap-2"
        >
          {saving && <LoadingSpinner mode="inline" size="small" />}
          {saving ? "در حال اعمال تغییرات..." : "ذخیره و اعمال نرخ"}
        </button>
      </div>
    </div>
  );
}