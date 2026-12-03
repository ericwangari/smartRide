'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Building2,
  X,
  CreditCard,
  MessageSquare,
  Bus,
  MapPin,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const LocationPickerMap = dynamic(() => import('@/components/map/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-52 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-center text-xs text-slate-400">
      Loading location picker map...
    </div>
  ),
});

interface RegisterSchoolModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function RegisterSchoolModal({
  onClose,
  onSuccess,
}: RegisterSchoolModalProps) {
  const [name, setName] = useState('');
  const [paybillNumber, setPaybillNumber] = useState('');
  const [smsBalance, setSmsBalance] = useState('1000');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(-1.2864); // Default Nairobi CBD until pinned
  const [longitude, setLongitude] = useState(36.8172);
  const [includeFirstBus, setIncludeFirstBus] = useState(true);
  const [initialBusPlate, setInitialBusPlate] = useState('');
  const [initialRouteName, setInitialRouteName] = useState('');
  const [initialAssistantName, setInitialAssistantName] = useState('');
  const [initialAssistantPhone, setInitialAssistantPhone] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/schools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          paybillNumber,
          smsBalance: Number(smsBalance) || 500,
          latitude,
          longitude,
          address,
          ...(includeFirstBus
            ? {
                initialBusPlate,
                initialRouteName,
                initialAssistantName,
                initialAssistantPhone,
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not register school.');
        setIsSubmitting(false);
        return;
      }

      setSuccessMsg(data.message || `${name} registered!`);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 900);
    } catch (err) {
      console.error(err);
      setError('Network error while registering school.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 text-white shadow-2xl relative my-8 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center font-black shadow-lg">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Onboard New School Tenant</h2>
            <p className="text-xs text-slate-400">
              Pin the school&apos;s campus location for maps, routes &amp; live tracking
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
                School Name
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-amber-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Makini School Nairobi"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-semibold text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                Campus Area / Address
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Ngong Rd, Kilimani"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                M-Pesa Paybill (Optional)
              </label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={paybillNumber}
                  onChange={(e) => setPaybillNumber(e.target.value)}
                  placeholder="e.g. 247247"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                Starter SMS Credits
              </label>
              <div className="relative">
                <MessageSquare className="w-4 h-4 text-blue-400 absolute left-3 top-3" />
                <input
                  type="number"
                  min={0}
                  required
                  value={smsBalance}
                  onChange={(e) => setSmsBalance(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono font-bold text-white outline-none"
                />
              </div>
            </div>
          </div>

          {/* Interactive Campus Location Pin */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
            <label className="text-[11px] uppercase font-bold text-amber-400 tracking-wider block">
              Pin School Campus Location (Required for Fleet Maps)
            </label>
            <LocationPickerMap
              latitude={latitude}
              longitude={longitude}
              onChange={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              heightClass="h-48"
            />
          </div>

          {/* Toggle First Bus Onboarding */}
          <div className="pt-2 border-t border-slate-800">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <Bus className="w-4 h-4 text-amber-400" />
                <span>Assign First Bus &amp; Route Now</span>
              </span>
              <input
                type="checkbox"
                checked={includeFirstBus}
                onChange={(e) => setIncludeFirstBus(e.target.checked)}
                className="w-4 h-4 accent-amber-400 rounded"
              />
            </label>
          </div>

          {includeFirstBus && (
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Bus Plate Number
                  </label>
                  <input
                    type="text"
                    required={includeFirstBus}
                    value={initialBusPlate}
                    onChange={(e) => setInitialBusPlate(e.target.value.toUpperCase())}
                    placeholder="e.g. KDK 789B"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl text-xs font-mono font-bold text-white uppercase outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Route Name
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      required={includeFirstBus}
                      value={initialRouteName}
                      onChange={(e) => setInitialRouteName(e.target.value)}
                      placeholder="Ngong Rd - Karen"
                      className="w-full pl-8 pr-2.5 py-2 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl text-xs text-white outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Conductor Name
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={initialAssistantName}
                      onChange={(e) => setInitialAssistantName(e.target.value)}
                      placeholder="John Kamau"
                      className="w-full pl-8 pr-2.5 py-2 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl text-xs text-white outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Conductor Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-2.5" />
                    <input
                      type="tel"
                      value={initialAssistantPhone}
                      onChange={(e) => setInitialAssistantPhone(e.target.value)}
                      placeholder="0712345678"
                      className="w-full pl-8 pr-2.5 py-2 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl text-xs font-mono text-white outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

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
              {isSubmitting ? 'Onboarding...' : 'Register School'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
