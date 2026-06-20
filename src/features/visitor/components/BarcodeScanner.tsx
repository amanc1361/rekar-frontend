'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Camera, AlertCircle, RotateCcw } from 'lucide-react';

type Props = {
  onDetect: (code: string) => void;
  onClose: () => void;
};

// تشخیص پشتیبانی BarcodeDetector
type BarcodeDetectorType = new (opts?: { formats?: string[] }) => {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string; format: string }>>;
};

// formats که در حسابداری معمول است
const SUPPORTED_FORMATS = [
  'ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a', 'upc_e',
];

/**
 * BarcodeScanner — اسکن بارکد محصول با دوربین
 *
 * Strategy:
 *   1. اگر BarcodeDetector native موجود باشد (Chrome, Edge, Samsung): از آن استفاده کن
 *   2. در غیر این صورت (Safari iOS): از ZXing fallback استفاده کن
 *
 * UX:
 *   - تمام صفحه (overlay) با video preview
 *   - یک فریم guide در وسط
 *   - دکمه X برای بستن
 *   - دکمه چرخش دوربین (front/back)
 *   - پس از اولین detect، صدای بیپ و callback
 */
export function BarcodeScanner({ onDetect, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const detectedRef = useRef(false); // prevent double-detect
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const start = async () => {
      try {
        // درخواست دوربین
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // انتخاب strategy
        const BD = (window as unknown as { BarcodeDetector?: BarcodeDetectorType }).BarcodeDetector;
        if (BD) {
          startNativeDetection(BD);
        } else {
          setUsingFallback(true);
          await startZxingDetection();
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'خطا در دسترسی به دوربین';
        setError(getCameraErrorMessage(msg));
      }
    };

    const startNativeDetection = (BD: BarcodeDetectorType) => {
      const detector = new BD({ formats: SUPPORTED_FORMATS });
      // canvas برای capture فریم
      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }

      const tick = async () => {
        if (cancelled || detectedRef.current || !videoRef.current) return;
        const video = videoRef.current;
        if (video.readyState < 2) {
          animationRef.current = requestAnimationFrame(tick);
          return;
        }
        try {
          const results = await detector.detect(video);
          if (results.length > 0) {
            handleDetect(results[0].rawValue);
            return;
          }
        } catch {
          // ignore frame errors
        }
        animationRef.current = requestAnimationFrame(tick);
      };
      animationRef.current = requestAnimationFrame(tick);
    };

    const startZxingDetection = async () => {
      // dynamic import — فقط در صورت نیاز bundle می‌شود
      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      if (cancelled) return;
      const reader = new BrowserMultiFormatReader();
      const video = videoRef.current;
      if (!video) return;
      try {
        await reader.decodeFromVideoElement(video, (result) => {
          if (result && !detectedRef.current) {
            handleDetect(result.getText());
            // reset برای detect بعدی (اگر کاربر cancel کرد)
            try {
              // @ts-expect-error — reset روی برخی نسخه‌ها
              reader.reset?.();
            } catch {
              // ignore
            }
          }
        });
      } catch (e) {
        if (!cancelled) {
          setError('خطا در فعال‌سازی scanner');
        }
      }
    };

    const handleDetect = (code: string) => {
      if (detectedRef.current) return;
      detectedRef.current = true;
      // bzz
      if ('vibrate' in navigator) {
        try {
          navigator.vibrate(50);
        } catch {
          // ignore
        }
      }
      onDetect(code);
    };

    void start();

    return () => {
      cancelled = true;
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      detectedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col" dir="rtl">
      {/* Header */}
      <header className="absolute top-0 inset-x-0 z-10 bg-black/70 text-white px-4 py-3 flex items-center gap-3 pb-[env(safe-area-inset-top)]">
        <button onClick={onClose} className="p-2 -ms-2">
          <X size={22} />
        </button>
        <div className="flex-1 text-sm font-medium">اسکن بارکد محصول</div>
        <button
          onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
          className="p-2 -me-2"
          title="چرخش دوربین"
        >
          <RotateCcw size={18} />
        </button>
      </header>

      {/* Video preview */}
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full h-full object-cover"
        />

        {/* Guide frame */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-64 h-40 sm:w-80 sm:h-48">
            {/* corners */}
            <div className="absolute top-0 start-0 w-8 h-8 border-t-4 border-s-4 border-white rounded-tl-lg" />
            <div className="absolute top-0 end-0 w-8 h-8 border-t-4 border-e-4 border-white rounded-tr-lg" />
            <div className="absolute bottom-0 start-0 w-8 h-8 border-b-4 border-s-4 border-white rounded-bl-lg" />
            <div className="absolute bottom-0 end-0 w-8 h-8 border-b-4 border-e-4 border-white rounded-br-lg" />
            {/* scan line animation */}
            <div className="absolute inset-x-4 top-1/2 h-0.5 bg-[var(--primary)] animate-pulse" />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-black/70 text-white text-center text-xs py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {error ? (
          <div className="flex items-center justify-center gap-2 text-[var(--warning,#fcd34d)]">
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 opacity-80">
            <Camera size={12} />
            <span>بارکد را در کادر قرار دهید</span>
            {usingFallback && <span className="opacity-60">(حالت سازگار)</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function getCameraErrorMessage(raw: string): string {
  const r = raw.toLowerCase();
  if (r.includes('denied') || r.includes('permission')) {
    return 'اجازه دسترسی به دوربین داده نشد';
  }
  if (r.includes('notfound') || r.includes('no camera')) {
    return 'دوربین در دسترس نیست';
  }
  if (r.includes('notreadable') || r.includes('in use')) {
    return 'دوربین در حال استفاده توسط برنامه دیگر است';
  }
  return raw;
}
