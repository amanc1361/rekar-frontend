'use client';

import { useEffect, useState } from 'react';

/**
 * useCountdown — شمارش معکوس از totalSeconds به ۰
 *
 * هر ثانیه عدد را کاهش می‌دهد. وقتی به صفر رسید، onComplete صدا می‌شود.
 * resetKey برای ریست کردن شمارش (مثلاً بعد از resend OTP).
 *
 * @returns secondsLeft, isComplete, reset
 */
export function useCountdown(
  totalSeconds: number,
  options: { onComplete?: () => void; resetKey?: unknown } = {}
): { secondsLeft: number; isComplete: boolean; reset: (next?: number) => void } {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);

  useEffect(() => {
    setSecondsLeft(totalSeconds);
    // intentionally include resetKey to force re-run when it changes
  }, [totalSeconds, options.resetKey]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      options.onComplete?.();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
    // omit options to avoid loops; we only care about secondsLeft
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const reset = (next?: number) => setSecondsLeft(next ?? totalSeconds);

  return { secondsLeft, isComplete: secondsLeft <= 0, reset };
}

/** فرمت ثانیه به MM:SS */
export function formatSeconds(s: number): string {
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
