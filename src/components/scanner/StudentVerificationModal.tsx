'use client';

import { useEffect, useState } from 'react';
import type { OfflineStudent } from '@/lib/db-dexie';
import type { ScanAction, VerificationMethod } from '@/lib/types';
import { CheckCircle2, AlertTriangle, X, ShieldAlert, Phone, QrCode, UserCheck } from 'lucide-react';

interface StudentVerificationModalProps {
  student: OfflineStudent;
  action: ScanAction;
  verificationMethod?: VerificationMethod;
  busPlate: string;
  onDismiss: () => void;
  autoCloseMs?: number;
}

export default function StudentVerificationModal({
  student,
  action,
  verificationMethod = 'QR_SCAN',
  busPlate,
  onDismiss,
  autoCloseMs = 3500,
}: StudentVerificationModalProps) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remainingPct = Math.max(0, 100 - (elapsed / autoCloseMs) * 100);
      setProgress(remainingPct);
      if (remainingPct <= 0) {
        clearInterval(interval);
        onDismiss();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [autoCloseMs, onDismiss]);

  const isPaid = student.transportFeeStatus === 'PAID';
  const isPartial = student.transportFeeStatus === 'PARTIAL';
  const isArrears = student.transportFeeStatus === 'ARREARS';

  return (
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-slate-900 border-4 border-amber-400 rounded-3xl p-6 shadow-2xl text-white relative overflow-hidden"
      >
        {/* Countdown Bar */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-slate-800">
          <div
            className="h-full bg-amber-400 transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Close Button */}
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Action Header Banner */}
        <div className="text-center mt-2 mb-4">
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-black tracking-wide uppercase ${
              action === 'BOARDED'
                ? 'bg-emerald-500 text-slate-950 border-2 border-emerald-300'
                : 'bg-blue-500 text-white border-2 border-blue-300'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>{action === 'BOARDED' ? '✓ BOARDED BUS' : '✓ DROPPED OFF'}</span>
          </div>

          <div className="flex items-center justify-center gap-2 mt-2">
            <span className="text-xs text-slate-400 font-mono">Bus: {busPlate}</span>
            <span className="text-slate-600">•</span>
            {verificationMethod === 'MANUAL_ROSTER' ? (
              <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <UserCheck className="w-3 h-3" />
                <span>Manual (No Card)</span>
              </span>
            ) : (
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <QrCode className="w-3 h-3" />
                <span>QR Smart Tag</span>
              </span>
            )}
          </div>
        </div>

        {/* Student Photo & Identity */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative">
            {student.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.photoUrl}
                alt={student.fullName}
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-xl"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-amber-400 text-slate-950 font-black text-3xl flex items-center justify-center border-4 border-white shadow-xl">
                {student.fullName.charAt(0)}
              </div>
            )}
            <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-[10px] font-bold text-white">
              ✓
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-black text-white leading-tight">
              {student.fullName}
            </h2>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="bg-slate-800 text-amber-300 font-mono font-bold px-2.5 py-0.5 rounded text-xs">
                {student.admNumber}
              </span>
              <span className="text-slate-300 text-xs font-semibold">
                {student.grade}
              </span>
            </div>
            {student.pickupStage && (
              <p className="text-[11px] text-slate-400 mt-1">
                📍 {student.pickupStage}
              </p>
            )}
          </div>
        </div>

        {/* Transport Fee Status Badge */}
        <div className="mt-4 pt-3 border-t border-slate-800">
          <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1.5 text-center">
            Transport Fee Verification
          </div>

          {isPaid && (
            <div className="bg-emerald-500/20 border-2 border-emerald-500 text-emerald-300 p-2.5 rounded-2xl flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-xs">
                ✓
              </div>
              <div className="text-xs">
                <p className="font-black text-white">Transport Fee PAID</p>
                <p className="text-emerald-300/80 text-[11px]">Account up to date for this term.</p>
              </div>
            </div>
          )}

          {isPartial && (
            <div className="bg-amber-500/20 border-2 border-amber-500 text-amber-300 p-2.5 rounded-2xl flex items-center gap-3">
              <AlertTriangle className="w-7 h-7 text-amber-400 shrink-0" />
              <div className="text-xs">
                <p className="font-black text-white">PARTIAL BALANCE</p>
                <p className="text-amber-300/90 text-[11px]">Partial balance pending. Child permitted.</p>
              </div>
            </div>
          )}

          {isArrears && (
            <div className="bg-rose-500/20 border-2 border-rose-500 text-rose-300 p-2.5 rounded-2xl flex items-center gap-3 animate-pulse">
              <ShieldAlert className="w-7 h-7 text-rose-400 shrink-0" />
              <div className="text-xs">
                <p className="font-black text-rose-200">FEE ARREARS — NOTIFY ADMIN</p>
                <p className="text-rose-300/90 text-[11px]">Account overdue. Inform school finance office.</p>
              </div>
            </div>
          )}
        </div>

        {/* Parent Notification Confirmation */}
        <div className="mt-3 bg-slate-800/80 rounded-xl p-2.5 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-amber-400" />
            <span>Parent: {student.parentName}</span>
          </div>
          <span className="font-mono text-emerald-400 font-bold">
            {student.parentPhone}
          </span>
        </div>

        {/* Note if manual roster */}
        {verificationMethod === 'MANUAL_ROSTER' && (
          <p className="text-[10px] text-amber-300 text-center mt-2 font-medium bg-amber-500/10 py-1 px-2 rounded-lg border border-amber-500/30">
            SMS Note sent to parent: please carry Smart Tag tomorrow.
          </p>
        )}

        {/* Big Tap to Continue Button */}
        <button
          onClick={onDismiss}
          className="w-full mt-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 rounded-2xl text-sm shadow-lg active:scale-98 transition flex items-center justify-center gap-2"
        >
          <span>Tap for Next Child</span>
          <span className="text-xs opacity-75 font-mono">({Math.ceil(progress / 30)}s)</span>
        </button>
      </div>
    </div>
  );
}
