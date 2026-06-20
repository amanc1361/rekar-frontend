'use client';

import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

type BarcodeProps = {
  value: string;
  format?: 'CODE128' | 'EAN13';
  height?: number;
  displayValue?: boolean;
};

/** بارکد خطی (Code128 پیش‌فرض) به‌صورت SVG */
export function Barcode({ value, format = 'CODE128', height = 50, displayValue = true }: BarcodeProps) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, {
        format,
        height,
        displayValue,
        fontSize: 12,
        margin: 4,
        lineColor: '#000000',
        background: '#ffffff',
      });
    } catch {
      // مقدار نامعتبر برای این فرمت — نادیده بگیر
    }
  }, [value, format, height, displayValue]);

  return <svg ref={ref} />;
}

/** کد QR به‌صورت canvas */
export function QRCodeView({ value, size = 96 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current || !value) return;
    QRCode.toCanvas(ref.current, value, { width: size, margin: 1 }, () => {});
  }, [value, size]);

  return <canvas ref={ref} width={size} height={size} />;
}
