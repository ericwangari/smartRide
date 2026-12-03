'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, X, CheckCircle2, AlertCircle } from 'lucide-react';

const LocationPickerMap = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-60 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-center text-xs text-slate-400">
      Loading location picker map...
    </div>
  ),
});

interface PinSchoolLocationModalProps {
  schoolId: string;
  schoolName: string;
  initialLat?: number | null;
  initialLng?: number | null;
  initialAddress?: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PinSchoolLocationModal({
  schoolId,
  schoolName,
  initialLat,
  initialLng,
  initialAddress,
  onClose,
  onSuccess,
}: PinSchoolLocationModalProps) {
  const [latitude, setLatitude] = useState<number>(initialLat ?? -1.2864);
  const [longitude, setLongitude] = useState<number>(initialLng ?? 36.8172);
  const [address, setAddress] = useState<string>(initialAddress || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

    try {
      const res = await fetch('/api/schools', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId,
          latitude,
          longitude,
          address,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not update school location.');
        setIsSaving(false);
        return;
      }

      setSaved(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 700);
    } catch {
      setError('Network error while saving location.');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-xl bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 text-white shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Pin School Campus Location</h2>
            <p className="text-xs text-slate-400">{schoolName}</p>
          </div>
        </div>

        {error && (
          <div className="mb-3 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {saved && (
          <div className="mb-3 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Campus location pinned! Updating maps...</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Campus Area / Address Label
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Juja, Kiambu County"
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
            />
          </div>

          <LocationPickerMap
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            heightClass="h-60"
          />

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save Campus Pin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
