'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapPin, Crosshair } from 'lucide-react';

interface LocationPickerMapProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  heightClass?: string;
}

const KENYAN_AREA_PRESETS = [
  { label: 'Nairobi CBD', lat: -1.2864, lng: 36.8172 },
  { label: 'Juja', lat: -1.1025, lng: 37.0145 },
  { label: 'Ruiru', lat: -1.1485, lng: 36.9608 },
  { label: 'Kitengela', lat: -1.4733, lng: 36.9617 },
  { label: 'Karen', lat: -1.3192, lng: 36.7068 },
  { label: 'Westlands', lat: -1.2673, lng: 36.8112 },
  { label: 'Thika', lat: -1.0332, lng: 37.0693 },
  { label: 'Mombasa', lat: -4.0435, lng: 39.6682 },
  { label: 'Kisumu', lat: -0.0917, lng: 34.768 },
  { label: 'Nakuru', lat: -0.3031, lng: 36.08 },
];

export default function LocationPickerMap({
  latitude,
  longitude,
  onChange,
  heightClass = 'h-56',
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const [locating, setLocating] = useState(false);

  onChangeRef.current = onChange;

  useEffect(() => {
    let isMounted = true;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (!isMounted || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [latitude, longitude],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: 'shuleride-picker-pin',
        html: `<div style="background:#facc15;color:#0f172a;padding:4px 10px;border-radius:9999px;font-weight:900;font-size:11px;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.5);white-space:nowrap;">🏫 School Campus</div>`,
        iconSize: [130, 28],
        iconAnchor: [65, 26],
      });

      const marker = L.marker([latitude, longitude], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current(
          Number(pos.lat.toFixed(6)),
          Number(pos.lng.toFixed(6))
        );
      });

      map.on('click', (e: any) => {
        const lat = Number(e.latlng.lat.toFixed(6));
        const lng = Number(e.latlng.lng.toFixed(6));
        marker.setLatLng([lat, lng]);
        onChangeRef.current(lat, lng);
      });

      mapRef.current = map;
      markerRef.current = marker;

      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    }

    init();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external lat/lng changes (e.g. preset click or GPS button)
  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
      mapRef.current.panTo([latitude, longitude]);
    }
  }, [latitude, longitude]);

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange(lat, lng);
        if (mapRef.current) {
          mapRef.current.setView([lat, lng], 15);
        }
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-amber-400" />
          <span>Click map or drag pin to set exact school location</span>
        </span>
        <button
          type="button"
          onClick={handleUseMyGps}
          disabled={locating}
          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition"
        >
          <Crosshair className="w-3 h-3" />
          <span>{locating ? 'Locating...' : 'Use My GPS'}</span>
        </button>
      </div>

      {/* Quick Town Presets */}
      <div className="flex flex-wrap gap-1">
        {KENYAN_AREA_PRESETS.map((area) => (
          <button
            key={area.label}
            type="button"
            onClick={() => {
              onChange(area.lat, area.lng);
              if (mapRef.current) {
                mapRef.current.setView([area.lat, area.lng], 14);
              }
            }}
            className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            {area.label}
          </button>
        ))}
      </div>

      {/* Interactive Leaflet Picker */}
      <div
        ref={containerRef}
        className={`w-full ${heightClass} rounded-2xl overflow-hidden border-2 border-slate-700 shuleride-dark-tiles z-0`}
      />

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-800">
        <span>Pinned Coordinates:</span>
        <span className="text-amber-400 font-bold">
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </span>
      </div>
    </div>
  );
}
