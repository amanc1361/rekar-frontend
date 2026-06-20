'use client';

import { useEffect, useRef, useState } from 'react';
import { Pen, Trash2, Check, X } from 'lucide-react';

type Props = {
  /** متن دکمه‌ی تأیید (مثلاً "تأیید سفارش") */
  submitLabel?: string;
  /** callback با data URL از امضا */
  onSubmit: (dataUrl: string) => void;
  onCancel?: () => void;
  /** عنوان سفارش */
  title?: string;
  /** نام مشتری برای نمایش */
  customerName?: string;
};

/**
 * SignaturePad — کاربر روی tablet/گوشی امضا می‌کند، خروجی PNG data URL
 *
 * Strategy:
 *   - Canvas با pointer events (touch + mouse)
 *   - Bezier smoothing برای امضای زیباتر
 *   - retina-aware (devicePixelRatio)
 *   - خروجی PNG با transparency
 *
 * Use case:
 *   - تأیید فاکتور: امضا اسکرین به‌عنوان proof-of-delivery
 *   - ذخیره به عنوان image در sales_documents.signature_image (آینده)
 *   - یا به‌صورت base64 در notes فاکتور (نسخه فعلی)
 */
export function SignaturePad({
  submitLabel = 'تأیید',
  onSubmit,
  onCancel,
  title = 'امضای مشتری',
  customerName,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [hasSignature, setHasSignature] = useState(false);

  // setup canvas با retina support
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0f172a';
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const getPoint = (e: PointerEvent | React.PointerEvent): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getPoint(e);
    if (pt) {
      lastPointRef.current = pt;
      // start path with a dot (in case تنها یک نقطه)
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.25, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
      }
    }
    setHasSignature(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    if (!pt) return;
    const last = lastPointRef.current;
    if (last) {
      // quadratic curve برای smoothing
      const midX = (last.x + pt.x) / 2;
      const midY = (last.y + pt.y) / 2;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.quadraticCurveTo(last.x, last.y, midX, midY);
      ctx.stroke();
    }
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSubmit = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasSignature) return;
    // PNG با transparency
    const dataUrl = canvas.toDataURL('image/png');
    onSubmit(dataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-primary)] flex flex-col" dir="rtl">
      {/* Header */}
      <header className="border-b border-[var(--border-primary)] px-5 py-3 flex items-center gap-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        {onCancel && (
          <button onClick={onCancel} className="p-1 -ms-1">
            <X size={20} />
          </button>
        )}
        <div className="flex-1">
          <div className="text-base font-bold">{title}</div>
          {customerName && (
            <div className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">
              {customerName}
            </div>
          )}
        </div>
      </header>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="flex-1 relative bg-[var(--bg-secondary)] border-2 border-dashed border-[var(--border-primary)] m-4 rounded-xl overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="absolute inset-0 touch-none cursor-crosshair bg-white"
          style={{ touchAction: 'none' }}
        />
        {!hasSignature && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none text-[var(--text-tertiary)]">
            <Pen size={36} className="opacity-40" />
            <div className="text-sm">با انگشت یا قلم در این کادر امضا کنید</div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-[var(--border-primary)] p-4 flex items-center gap-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={handleClear}
          disabled={!hasSignature}
          className="flex items-center gap-2 px-4 h-12 rounded-lg border border-[var(--border-primary)] text-sm disabled:opacity-30 active:scale-95"
        >
          <Trash2 size={14} />
          پاک‌کردن
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!hasSignature}
          className="flex-1 flex items-center justify-center gap-2 h-12 rounded-lg bg-[var(--primary)] text-white font-medium disabled:opacity-50 active:scale-95"
        >
          <Check size={16} />
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
