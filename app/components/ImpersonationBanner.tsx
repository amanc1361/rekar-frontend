"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function ImpersonationBanner() {
  const { data: session } = useSession();
  const router = useRouter();

  // @ts-ignore
  const isImpersonating = session?.impersonating;
  // @ts-ignore
  const userName = session?.user?.name || 'کاربر';

  if (!isImpersonating) {
    return null;
  }

  const handleStopImpersonation = async () => {
    try {
      const res = await fetch('/api/auth/stop-impersonation', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.redirectUrl) {
          window.location.href = data.redirectUrl; // Force reload to Apply cookies
        } else {
          window.location.reload();
        }
      } else {
        const data = await res.json().catch(() => ({}));
        alert(`Error stopping impersonation: ${data.details || data.error || res.statusText}`);
      }
    } catch (error) {
      console.error(error);
      alert('Failed to stop impersonation');
    }
  };

  return (
    <div className="bg-amber-400 text-black text-center p-2 font-semibold sticky top-0 z-[9999] shadow-md flex items-center justify-center gap-4">
      <span>شما در حال مشاهده سایت به عنوان <span className="font-bold">"{userName}"</span> هستید.</span>
      <button
        onClick={handleStopImpersonation}
        className="px-3 py-1 bg-black text-white text-sm rounded hover:bg-gray-800 transition-colors"
      >
        بازگشت به پنل ادمین
      </button>
    </div>
  );
}