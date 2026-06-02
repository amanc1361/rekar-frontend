"use client";

import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { RefreshCw, Save } from "lucide-react";
import { useAuthenticatedApi } from "@/app/hooks/useAuthenticatedApi";
import { adminApi } from "@/app/services/adminApi";
import ToggleSwitch from "@/app/components/shared/ToggleSwitch";
import MoneyInput from "@/app/components/shared/MonyInput";
import LoadingSpinner from "@/app/components/Loading/Loading";

export default function DollarSettingsClient() {
  const { api } = useAuthenticatedApi();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // State ها
  const [isManual, setIsManual] = useState(false);
  const [serverPrice, setServerPrice] = useState(""); // قیمتی که الان در سرور است
  const [inputPrice, setInputPrice] = useState("");   // قیمتی که ادمین تایپ می‌کند

  // دریافت اطلاعات اولیه
  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await api.get(adminApi.getDollarSettings());
      setIsManual(res.isManual);
      const p = res.price ? String(res.price) : "";
      setServerPrice(p);
      setInputPrice(p);
    } catch (error) {
      toast.error("خطا در دریافت اطلاعات نرخ ارز");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async () => {
    if (isManual && !inputPrice) {
      toast.error("لطفا قیمت را وارد کنید");
      return;
    }

    setSaving(true);
    try {
      await api.post(adminApi.setDollarSettings({
        isManual: isManual,
        // حذف کاماها قبل از ارسال
        price: inputPrice.replace(/,/g, "")
      }));
      
      toast.success("تنظیمات با موفقیت ذخیره و اعمال شد");
      // آپدیت قیمت نمایشی سرور
      setServerPrice(inputPrice);
    } catch (error: any) {
      toast.error(error?.message || "خطا در ذخیره تنظیمات");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-2xl mx-auto mt-8">
      {/* کارت اصلی */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        
        {/* هدر کارت */}
        <div className="bg-gray-50 dark:bg-gray-900/50 p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              تنظیمات نرخ ارز سیستم
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              تعیین نحوه محاسبه قیمت محصولات دلاری
            </p>
          </div>
          
          {/* نمایش وضعیت فعلی */}
          <div className="text-left">
            <div className="text-sm text-gray-500">نرخ فعلی سیستم</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 font-mono">
              {Number(serverPrice).toLocaleString()} <span className="text-sm">تومان</span>
            </div>
          </div>
        </div>

        {/* بدنه کارت */}
        <div className="p-6 space-y-8">
          
          {/* بخش ۱: انتخاب حالت */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-gray-200">حالت قیمت‌گذاری</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {isManual 
                  ? "قیمت ثابت است و توسط شما تعیین می‌شود." 
                  : "قیمت به صورت خودکار از بازار (API) دریافت می‌شود."}
              </p>
            </div>
            
            <div className="flex items-center gap-3 bg-white dark:bg-gray-800 p-2 rounded-lg border dark:border-gray-600">
              <span className={`text-sm ${!isManual ? "font-bold text-green-600" : "text-gray-400"}`}>
                اتوماتیک
              </span>
              <ToggleSwitch
                id="dollar-page-toggle"
                label=""
                checked={isManual}
                onChange={(e) => setIsManual(e.target.checked)}
              />
              <span className={`text-sm ${isManual ? "font-bold text-blue-600" : "text-gray-400"}`}>
                دستی
              </span>
            </div>
          </div>

          {/* بخش ۲: ورودی قیمت (فقط در حالت دستی) */}
          <div className={`transition-all duration-300 ${isManual ? "opacity-100 translate-y-0" : "opacity-40 grayscale pointer-events-none"}`}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              قیمت دستی دلار (تومان)
            </label>
            <MoneyInput
              value={inputPrice}
              onChange={(val) => setInputPrice(val)}
              placeholder="مثلا: ۵۰,۰۰۰"
              className="w-full text-lg py-3 text-center tracking-widest font-bold"
              disabled={!isManual}
            />
            {isManual && (
              <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                ⚠️ توجه: با ذخیره این تغییر، قیمت تمام محصولات دلاری بلافاصله با این نرخ محاسبه می‌شود.
              </p>
            )}
          </div>

          {/* دکمه‌های عملیات */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
            <button
              onClick={fetchData}
              className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 transition flex items-center gap-2"
              title="بارگذاری مجدد اطلاعات"
            >
              <RefreshCw size={18} />
              <span>ریست</span>
            </button>
            
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 dark:shadow-none transition flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {saving ? <LoadingSpinner mode="inline" size="small" /> : <Save size={18} />}
              <span>ذخیره تنظیمات</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}