'use client';

import { useState } from 'react';
import { Bus, X, MapPin, User, Phone, Users, CheckCircle2, AlertCircle } from 'lucide-react';

interface RegisterBusModalProps {
  schoolId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const KENYAN_ROUTE_PRESETS = [
  'Kitengela - Mlolongo - Mombasa Rd',
  'Ngong Road - Karen - Junction Route',
  'Langata Road - Rongai Express',
  'Waiyaki Way - Westlands - Kangemi',
];

export default function RegisterBusModal({
  schoolId,
  onClose,
  onSuccess,
}: RegisterBusModalProps) {
  const [plateNumber, setPlateNumber] = useState('');
  const [routeName, setRouteName] = useState('');
  const [capacity, setCapacity] = useState('33');
  const [assistantName, setAssistantName] = useState('');
  const [assistantPhone, setAssistantPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/buses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId,
          plateNumber,
          routeName,
          capacity: Number(capacity) || 33,
          assistantName,
          assistantPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not register bus.');
        setIsSubmitting(false);
        return;
      }

      setSuccessMsg(data.message || `Bus ${plateNumber.toUpperCase()} registered!`);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 900);
    } catch (err) {
      console.error(err);
      setError('Network error while registering bus.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 text-white shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-lg">
            <Bus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Register New Bus &amp; Route</h2>
            <p className="text-xs text-slate-400">
              Adds vehicle to Admin Console, Live Fleet Map &amp; Bus Scanner PWA
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                Number Plate
              </label>
              <div className="relative">
                <Bus className="w-4 h-4 text-amber-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. KDC 123A"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono font-bold text-white uppercase outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                Seat Capacity
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-blue-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min={10}
                  max={65}
                  required
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono font-bold text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Route Name &amp; Corridor
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                placeholder="e.g. Kitengela - Mlolongo - Mombasa Rd"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 mt-2">
              {KENYAN_ROUTE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRouteName(preset)}
                  className="text-[10px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                Conductor / Assistant Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={assistantName}
                  onChange={(e) => setAssistantName(e.target.value)}
                  placeholder="e.g. Kamau Njoroge"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                Conductor Phone (+254...)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={assistantPhone}
                  onChange={(e) => setAssistantPhone(e.target.value)}
                  placeholder="0712345678 or +2547..."
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono text-white outline-none"
                />
              </div>
            </div>
          </div>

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
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : 'Save Bus & Route'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
