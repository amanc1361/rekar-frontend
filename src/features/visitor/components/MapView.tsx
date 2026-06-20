'use client';

import { useEffect, useRef } from 'react';
import type { Map, Marker as LMarker, LatLngTuple } from 'leaflet';

// CSS لازم برای Leaflet (دائماً import شود از layout)
// import 'leaflet/dist/leaflet.css'  ← در layout انجام می‌شود

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  color?: 'primary' | 'success' | 'danger' | 'warning';
};

type Props = {
  /** مرکز نقشه (default: تهران) */
  center?: LatLngTuple;
  /** زوم اولیه (default: 13) */
  zoom?: number;
  /** نشانه‌ها */
  markers?: MapMarker[];
  /** ارتفاع نقشه */
  height?: string;
  /** کلیک روی نقشه */
  onMapClick?: (lat: number, lng: number) => void;
  /** کلیک روی marker */
  onMarkerClick?: (id: string) => void;
  /** اگر داده شود، خط مسیر بین markerها رسم می‌شود */
  drawPath?: boolean;
};

const TEHRAN: LatLngTuple = [35.6892, 51.389];

// رنگ‌های marker (با pure CSS divIcon — بدون فایل تصویری)
const MARKER_COLORS = {
  primary: '#15803d', // green
  success: '#16a34a',
  danger: '#dc2626',
  warning: '#d97706',
};

/**
 * MapView — نقشه Leaflet با OpenStreetMap tiles
 *
 * استفاده:
 *   <MapView center={[35.69, 51.38]} markers={[{ id: '1', lat: 35.7, lng: 51.4 }]} />
 *
 * نکته: این component فقط در client اجرا می‌شود (use client)
 * چون Leaflet به window دسترسی دارد.
 */
export function MapView({
  center = TEHRAN,
  zoom = 13,
  markers = [],
  height = '400px',
  onMapClick,
  onMarkerClick,
  drawPath = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const markersRef = useRef<LMarker[]>([]);

  // init نقشه
  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) return; // already initialized

    let cancelled = false;

    // dynamic import — Leaflet فقط در client بارگذاری شود
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center,
        zoom,
        attributionControl: true,
        zoomControl: true,
      });

      // OpenStreetMap tiles (رایگان، در ایران بدون filter)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      if (onMapClick) {
        map.on('click', (e) => {
          onMapClick(e.latlng.lat, e.latlng.lng);
        });
      }

      mapRef.current = map;
      // force resize on mount (helpful for containers that render before visible)
      setTimeout(() => map.invalidateSize(), 100);
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // به‌روزرسانی markers
  useEffect(() => {
    if (!mapRef.current) return;
    let cancelled = false;

    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !mapRef.current) return;

      // پاک‌کردن markers قبلی
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      // اضافه‌کردن جدید
      const positions: LatLngTuple[] = [];
      markers.forEach((m) => {
        const color = MARKER_COLORS[m.color ?? 'primary'];
        const icon = L.divIcon({
          className: 'rekar-map-marker',
          html: `<div style="
            width:24px;height:24px;border-radius:50%;background:${color};
            border:3px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);
            display:flex;align-items:center;justify-content:center;
            color:white;font-size:11px;font-weight:bold;
          ">${m.label?.[0] ?? '•'}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
        const marker = L.marker([m.lat, m.lng], { icon })
          .addTo(mapRef.current!)
          .on('click', () => onMarkerClick?.(m.id));
        if (m.label) {
          marker.bindPopup(`<div style="font-family:Tahoma,sans-serif;font-size:13px">${escapeHtml(m.label)}</div>`);
        }
        markersRef.current.push(marker);
        positions.push([m.lat, m.lng]);
      });

      // مسیر اختیاری
      if (drawPath && positions.length > 1) {
        L.polyline(positions, {
          color: '#15803d',
          weight: 3,
          opacity: 0.7,
          dashArray: '5, 8',
        }).addTo(mapRef.current);
      }

      // auto-fit به همه markers
      if (positions.length > 0) {
        if (positions.length === 1) {
          mapRef.current.setView(positions[0], 15);
        } else {
          mapRef.current.fitBounds(positions, { padding: [30, 30] });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(markers), drawPath]);

  return <div ref={containerRef} style={{ height, width: '100%', borderRadius: '0.5rem' }} />;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
