'use client';

import { useState } from 'react';
import {
  UserPlus,
  X,
  User,
  GraduationCap,
  MapPin,
  Phone,
  Bus,
  CheckCircle2,
  AlertCircle,
  Hash,
} from 'lucide-react';

interface RegisterStudentModalProps {
  schoolId: string;
  buses: Array<{ id: string; plateNumber: string; routeName: string }>;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RegisterStudentModal({
  schoolId,
  buses,
  onClose,
  onSuccess,
}: RegisterStudentModalProps) {
  const [admNumber, setAdmNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [grade, setGrade] = useState('Grade 4 East');
  const [busId, setBusId] = useState(buses[0]?.id || '');
  const [pickupStage, setPickupStage] = useState('Stage 1: Ruiru Bypass Junction');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [transportFeeStatus, setTransportFeeStatus] = useState<'PAID' | 'PARTIAL' | 'ARREARS'>('PAID');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId,
          busId: busId || null,
          admNumber,
          fullName,
          grade,
          pickupStage,
          parentName,
          parentPhone,
          transportFeeStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not register student.');
        setIsSubmitting(false);
        return;
      }

      setSuccessMsg(data.message || `${fullName} registered!`);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 800);
    } catch {
      setError('Network error while registering student.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 text-white shadow-2xl relative my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500 text-white flex items-center justify-center font-black shadow-lg">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Register New Student</h2>
            <p className="text-xs text-slate-400">
              Auto-generates a QR Smart Tag &amp; syncs to the assigned bus roster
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Admission No.
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-amber-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={admNumber}
                  onChange={(e) => setAdmNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. JPA-2026-011"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono font-bold text-white uppercase outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Grade / Class
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-blue-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="e.g. Grade 4 East"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
              Student Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Joy Wanjiru Njoroge"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Assigned Bus
              </label>
              <div className="relative">
                <Bus className="w-4 h-4 text-amber-400 absolute left-3 top-3" />
                <select
                  value={busId}
                  onChange={(e) => setBusId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-xs font-bold text-white outline-none"
                >
                  <option value="">Unassigned</option>
                  {buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.plateNumber} — {b.routeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Pickup Stage
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={pickupStage}
                  onChange={(e) => setPickupStage(e.target.value)}
                  placeholder="Stage 2: Kimbo Stage"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-xs text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Parent Name
              </label>
              <input
                type="text"
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="e.g. Mary Njoroge"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Parent Phone (+254...)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="0712345678"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl text-sm font-mono text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Transport Fee Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['PAID', 'PARTIAL', 'ARREARS'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setTransportFeeStatus(status)}
                  className={`py-2 rounded-xl text-xs font-black border transition ${
                    transportFeeStatus === status
                      ? status === 'PAID'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : status === 'PARTIAL'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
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
              className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : 'Register Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
