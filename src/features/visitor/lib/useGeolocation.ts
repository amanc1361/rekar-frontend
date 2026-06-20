'use client';

import { useState, useEffect, useCallback } from 'react';

export type GeoCoords = {
  latitude: number;
  longitude: number;
  accuracy: number; // meters
};

export type GeoState = {
  coords: GeoCoords | null;
  loading: boolean;
  error: string | null;
  permission: 'granted' | 'denied' | 'prompt' | 'unsupported' | 'unknown';
};

const PERMISSION_KEY = 'rekar_visitor_geo_consent';

/**
 * هل user قبلاً موافقت کرده با GPS tracking؟
 * این consent جدا از browser permission است — برای رضایت‌نامه business
 */
export function hasGeoConsent(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(PERMISSION_KEY) === 'true';
}

export function setGeoConsent(value: boolean): void {
  if (typeof window === 'undefined') return;
  if (value) {
    localStorage.setItem(PERMISSION_KEY, 'true');
  } else {
    localStorage.removeItem(PERMISSION_KEY);
  }
}

/**
 * useGeolocation — درخواست موقعیت با دقت بالا
 *
 * usage:
 *   const { coords, loading, error, request } = useGeolocation();
 *   <button onClick={request}>دریافت موقعیت</button>
 *   {coords && <p>{coords.latitude}, {coords.longitude}</p>}
 *
 * نکته‌ها:
 *   - فقط بعد از کلیک user اجرا می‌شود (نه auto)
 *   - با enableHighAccuracy=true دقت بهتر اما batt مصرف بیشتر
 *   - timeout 15s تا در مناطق ضعیف GPS بلاک نشود
 */
export function useGeolocation(autoRequest = false) {
  const [state, setState] = useState<GeoState>({
    coords: null,
    loading: false,
    error: null,
    permission: 'unknown',
  });

  // چک permission اولیه
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('geolocation' in navigator)) {
      setState((s) => ({ ...s, permission: 'unsupported' }));
      return;
    }
    if ('permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((p) => {
          setState((s) => ({
            ...s,
            permission: p.state as GeoState['permission'],
          }));
        })
        .catch(() => {
          // ignore — برخی مرورگرها support نمی‌کنند
        });
    }
  }, []);

  const request = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState((s) => ({
        ...s,
        error: 'این مرورگر از GPS پشتیبانی نمی‌کند',
        permission: 'unsupported',
      }));
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          coords: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
          },
          loading: false,
          error: null,
          permission: 'granted',
        });
      },
      (err) => {
        let msg = 'خطا در دریافت موقعیت';
        if (err.code === 1) msg = 'اجازه دسترسی به GPS داده نشد';
        else if (err.code === 2) msg = 'GPS در دسترس نیست — wifi/شبکه چک کنید';
        else if (err.code === 3) msg = 'زمان دریافت موقعیت تمام شد — دوباره تلاش کنید';
        setState((s) => ({
          ...s,
          loading: false,
          error: msg,
          permission: err.code === 1 ? 'denied' : s.permission,
        }));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }, []);

  // auto-request اگر خواسته شده
  useEffect(() => {
    if (autoRequest) {
      request();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRequest]);

  return { ...state, request };
}
